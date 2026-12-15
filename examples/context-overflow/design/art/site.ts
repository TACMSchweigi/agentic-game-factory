import type Phaser from "phaser";
import { PUZZLES } from "../../domain/puzzles";
import { METHOD, methodOf, PIECE_H, SITE } from "../../domain/site";
import { drawText } from "../font";
import { COLOR } from "../tokens";
import { drawCode, EDGE, IDE, SIDE } from "./blocks";
import { canvas } from "./pixels";

const POST_EVERY = 24;
// The front side under a loose line, which lifts it off the floor.
const LIFT = 3;

/**
 * Bakes the build site: its "fence", white so the state tints it, the "arrow" that points to it, and for puzzle i its
 * method "method-i" with three empty slots and its loose lines "line-i-0" to "line-i-2".
 */
export function bakeSite(scene: Phaser.Scene) {
  bakeFence(scene);
  bakeArrow(scene);
  PUZZLES.forEach(({ head, lines }, i) => {
    const { pieceW, w } = methodOf(i);
    draw(scene, `method-${i}`, w, METHOD.h, (ctx, fill) => {
      fill(EDGE, 0, 0, w, METHOD.h);
      fill(IDE.background, 1, 1, w - 2, METHOD.h - 2);
      drawCode(ctx, head, METHOD.pad / 2, 7);
      for (let slot = 0; slot < lines.length; slot++) {
        const y = METHOD.top + slot * METHOD.pitch;
        fill(IDE.lineNumber, METHOD.indent, y, pieceW, PIECE_H);
        fill(COLOR.outline, METHOD.indent + 1, y + 1, pieceW - 2, PIECE_H - 2);
        ctx.fillStyle = IDE.lineNumber;
        drawText(ctx, String(slot + 1), METHOD.pad / 2, y + 5);
      }
      drawCode(ctx, "}", METHOD.pad / 2, METHOD.h - 12);
    });
    lines.forEach((line, k) =>
      draw(scene, `line-${i}-${k}`, pieceW, PIECE_H, (ctx, fill) => {
        fill(COLOR.outline, 0, 0, pieceW, PIECE_H);
        fill(SIDE, 0, 0, pieceW, PIECE_H - 1);
        fill(IDE.lineNumber, 0, 0, pieceW, PIECE_H - LIFT);
        fill(IDE.background, 1, 1, pieceW - 2, PIECE_H - LIFT - 2);
        drawCode(ctx, line, METHOD.pad / 2, 4);
      }),
    );
  });
}

type Fill = (color: string, x: number, y: number, w: number, h: number) => void;

function draw(
  scene: Phaser.Scene,
  key: string,
  w: number,
  h: number,
  paint: (ctx: CanvasRenderingContext2D, fill: Fill) => void,
) {
  const texture = canvas(scene, key, w, h);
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
  draw(scene, "fence", w, h, (_, fill) => {
    fill("rgba(255, 255, 255, 0.05)", 0, 0, w, h);
    for (const inset of [2, 5]) {
      fill(COLOR.dim, inset, inset, w - 2 * inset, 1);
      fill(COLOR.dim, inset, h - 1 - inset, w - 2 * inset, 1);
      fill(COLOR.dim, inset, inset, 1, h - 2 * inset);
      fill(COLOR.dim, w - 1 - inset, inset, 1, h - 2 * inset);
    }
    for (let x = 0; x <= w - 8; x += (w - 8) / Math.round(w / POST_EVERY))
      for (const y of [0, h - 8]) fill(COLOR.white, Math.round(x) + 2, y, 4, 8);
    for (let y = 0; y <= h - 8; y += (h - 8) / Math.round(h / POST_EVERY))
      for (const x of [0, w - 8]) fill(COLOR.white, x + 2, Math.round(y), 4, 8);
  });
}

function bakeArrow(scene: Phaser.Scene) {
  draw(scene, "arrow", 16, 16, (_, fill) => {
    for (let x = 0; x < 8; x++) fill(COLOR.outline, 5 + x, x, 2, 16 - 2 * x);
    for (let x = 0; x < 6; x++) fill(COLOR.white, 6 + x, 2 + x, 1, 12 - 2 * x);
  });
}
