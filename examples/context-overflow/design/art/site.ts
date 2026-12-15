import type Phaser from "phaser";
import { looseLines, PUZZLES } from "../../domain/puzzles";
import { CHAR, METHOD, methodOf, PIECE_H, RESET, SITE } from "../../domain/site";
import { drawMono } from "../mono";
import { COLOR } from "../tokens";
import { drawCode, EDGE, IDE, SIDE } from "./blocks";
import { canvas, sharpCanvas } from "./pixels";

const POST_EVERY = 24;
// The front side under a loose line, which lifts it off the floor.
const LIFT = 3;

/**
 * Bakes the build site: its "fence" with the reset pad, white so the state tints it, the "arrow" that points to it, and for puzzle i its
 * method "method-i" with three empty slots and its loose lines "line-i-0", "line-i-1", ..., both at scale SHARP.
 */
export function bakeSite(scene: Phaser.Scene) {
  bakeFence(scene);
  bakeArrow(scene);
  PUZZLES.forEach((puzzle, i) => {
    const { pieceW, w } = methodOf(i);
    draw(sharpCanvas(scene, `method-${i}`, w, METHOD.h), (ctx, fill) => {
      fill(EDGE, 0, 0, w, METHOD.h);
      fill(IDE.background, 1, 1, w - 2, METHOD.h - 2);
      drawCode(ctx, puzzle.head, METHOD.pad / 2, 12, CHAR);
      for (let slot = 0; slot < puzzle.lines.length; slot++) {
        const y = METHOD.top + slot * METHOD.pitch;
        fill(IDE.lineNumber, METHOD.indent, y, pieceW, PIECE_H);
        fill(COLOR.outline, METHOD.indent + 1, y + 1, pieceW - 2, PIECE_H - 2);
        ctx.fillStyle = IDE.lineNumber;
        drawMono(ctx, String(slot + 1), METHOD.pad / 2, y + PIECE_H / 2, CHAR);
      }
      drawCode(ctx, "}", METHOD.pad / 2, METHOD.h - 11, CHAR);
    });
    looseLines(puzzle).forEach((line, k) =>
      draw(sharpCanvas(scene, `line-${i}-${k}`, pieceW, PIECE_H), (ctx, fill) => {
        fill(COLOR.outline, 0, 0, pieceW, PIECE_H);
        fill(SIDE, 0, 0, pieceW, PIECE_H - 1);
        fill(IDE.lineNumber, 0, 0, pieceW, PIECE_H - LIFT);
        fill(IDE.background, 1, 1, pieceW - 2, PIECE_H - LIFT - 2);
        drawCode(ctx, line, METHOD.pad / 2, (PIECE_H - LIFT) / 2, CHAR);
      }),
    );
  });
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

function bakeFence(scene: Phaser.Scene) {
  const { w, h } = SITE;
  draw(canvas(scene, "fence", w, h), (_, fill) => {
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
