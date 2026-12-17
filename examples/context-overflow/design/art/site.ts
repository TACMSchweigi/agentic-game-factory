import type Phaser from "phaser";
import { looseLines, type Puzzle, SLOT } from "../../domain/puzzles";
import {
  CHAR,
  METHOD,
  MILD,
  PIECE_H,
  RESET,
  type SiteKind,
  type Slab,
  slabOf,
  WILD,
} from "../../domain/site-layout";
import { drawMono } from "../mono";
import { COLOR } from "../tokens";
import { drawCode, EDGE, IDE, SIDE } from "./blocks";
import { canvas, sharpCanvas } from "./pixels";

const POST_EVERY = 24;
// The front side under a loose line, which lifts it off the floor.
const LIFT = 3;

/**
 * Bakes the build sites: each kind's fence "fence-<kind>" with the reset pad, white so the state tints it, the "arrow"
 * that points to a site, and for each puzzle its method "method-<name>" with its empty slots and its loose lines
 * "line-<name>-0", "line-<name>-1", ..., both at scale SHARP.
 */
export function bakeSite(scene: Phaser.Scene) {
  bakeArrow(scene);
  for (const kind of [MILD, WILD]) {
    bakeFence(scene, kind);
    for (const puzzle of kind.puzzles) {
      const slab = slabOf(puzzle);
      bakeMethod(scene, puzzle, slab);
      bakeLines(scene, puzzle, slab.pieceW);
    }
  }
}

function bakeMethod(
  scene: Phaser.Scene,
  { name, code }: Puzzle,
  { w, h, pieceW, rows }: Omit<Slab, "x" | "y">,
) {
  draw(sharpCanvas(scene, `method-${name}`, w, h), (ctx, fill) => {
    fill(EDGE, 0, 0, w, h);
    fill(IDE.background, 1, 1, w - 2, h - 2);
    let slot = 0;
    code.forEach((row, i) => {
      const y = rows[i];
      if (row !== SLOT) return drawCode(ctx, row, METHOD.pad / 2, y + 8, CHAR);
      fill(IDE.lineNumber, METHOD.indent, y, pieceW, PIECE_H);
      fill(COLOR.outline, METHOD.indent + 1, y + 1, pieceW - 2, PIECE_H - 2);
      ctx.fillStyle = IDE.lineNumber;
      drawMono(ctx, String(++slot), METHOD.pad / 2, y + PIECE_H / 2, CHAR);
    });
  });
}

function bakeLines(scene: Phaser.Scene, puzzle: Puzzle, w: number) {
  looseLines(puzzle).forEach((line, k) =>
    draw(sharpCanvas(scene, `line-${puzzle.name}-${k}`, w, PIECE_H), (ctx, fill) => {
      fill(COLOR.outline, 0, 0, w, PIECE_H);
      fill(SIDE, 0, 0, w, PIECE_H - 1);
      fill(IDE.lineNumber, 0, 0, w, PIECE_H - LIFT);
      fill(IDE.background, 1, 1, w - 2, PIECE_H - LIFT - 2);
      drawCode(ctx, line, METHOD.pad / 2, (PIECE_H - LIFT) / 2, CHAR);
    }),
  );
}

type Fill = (color: string, x: number, y: number, w: number, h: number) => void;

function draw(
  texture: ReturnType<typeof canvas>,
  paint: (ctx: CanvasRenderingContext2D, fill: Fill) => void,
) {
  if (!texture) return;
  const ctx = texture.getContext();
  paint(ctx, (color, x, y, width, height) => {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, width, height);
  });
  texture.refresh();
}

function bakeFence(scene: Phaser.Scene, { name, w, h }: SiteKind) {
  draw(canvas(scene, `fence-${name}`, w, h), (_, fill) => {
    // Dark and nearly opaque, so the floor's code does not mix with the puzzle's.
    fill("rgba(44, 44, 44, 0.94)", 0, 0, w, h);
    for (const inset of [2, 5]) {
      fill(COLOR.dim, inset, inset, w - 2 * inset, 1);
      fill(COLOR.dim, inset, h - 1 - inset, w - 2 * inset, 1);
      fill(COLOR.dim, inset, inset, 1, h - 2 * inset);
      fill(COLOR.dim, w - 1 - inset, inset, 1, h - 2 * inset);
    }
    fill(COLOR.dim, RESET.x, RESET.y, RESET.w, RESET.h);
    fill(COLOR.outline, RESET.x + 1, RESET.y + 1, RESET.w - 2, RESET.h - 2);
    for (let x = 0; x <= w - 8; x += (w - 8) / Math.round(w / POST_EVERY))
      for (const y of [0, h - 8]) fill(COLOR.white, Math.round(x) + 2, y, 4, 8);
    for (let y = 0; y <= h - 8; y += (h - 8) / Math.round(h / POST_EVERY))
      for (const x of [0, w - 8]) fill(COLOR.white, x + 2, Math.round(y), 4, 8);
  });
}

function bakeArrow(scene: Phaser.Scene) {
  draw(canvas(scene, "arrow", 16, 16), (_, fill) => {
    for (let x = 0; x < 8; x++) fill(COLOR.outline, 5 + x, x, 2, 16 - 2 * x);
    for (let x = 0; x < 6; x++) fill(COLOR.white, 6 + x, 2 + x, 1, 12 - 2 * x);
  });
}
