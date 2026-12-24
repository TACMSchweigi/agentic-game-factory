import type Phaser from "phaser";
import { bakeAura } from "./art/aura";
import { bakeBlocks } from "./art/blocks";
import { bakeDrops } from "./art/drops";
import { bakeDump } from "./art/dump";
import { bakeEffects } from "./art/effects";
import { bakeElites } from "./art/elites";
import { bakeExceptions } from "./art/exceptions";
import { bakeFloor } from "./art/floor";
import { bakeIcons } from "./art/icons";
import { canvas, frames, grid } from "./art/pixels";
import { bakeSite } from "./art/site";
import { drawText } from "./font";
import { COLOR } from "./tokens";

// The skills size their hit areas and scale their sprites by the textures' own measures.
export { GLOW_FRAMES, SHIELD_FRAMES } from "./art/aura";
export { ARC_RADIUS, BLAST_FRAMES, BLAST_RADIUS, FIELD_FRAMES, VIGNETTE, WAVE_RADIUS } from "./art/effects";
export { BYTES, DUMP_FRAMES } from "./art/dump";
export { TILE } from "./art/floor";
export { DIGIT_W, SWEEP_FRAMES } from "./art/icons";
export { SHARP } from "./art/pixels";

const HAKUI = [
  "................",
  "................",
  "......cccc......",
  "................",
  "................",
  "....oooooooo....",
  "...oTTTTTTTTo...",
  "..otTTttttttdo..",
  "..ottettttetdo..",
  "..ottettttetdo..",
  "..otttttttttdo..",
  "..otttttttttdo..",
  "..oddddddddddo..",
  "...oddddddddo...",
  "....oooooooo....",
  "....oo....oo....",
];

const TOKEN = ["..b..", ".bcb.", "bcbbb", ".bbb.", "..b.."];

/**
 * Bakes every texture the game shows, sprites as grids of characters, one art pixel each (PALETTE in art/pixels.ts).
 * A texture that exists already is kept, so a restart bakes nothing.
 */
export function bake(scene: Phaser.Scene) {
  frames(scene, "hakui", [
    grid(HAKUI),
    grid(HAKUI.map((row, y) => (y === 2 ? row.replaceAll("c", ".") : row))),
  ]);
  frames(scene, "token", [grid(TOKEN)]);
  bakeFloor(scene);
  bakeBlocks(scene);
  bakeSite(scene);
  bakeExceptions(scene);
  bakeExit(scene);
  bakeElites(scene);
  bakeEffects(scene);
  bakeDump(scene);
  bakeAura(scene);
  bakeIcons(scene);
  bakeDrops(scene);
}

/** Bakes System.exit(0), a pale walking box: the one thing on the field that is not an exception. */
function bakeExit(scene: Phaser.Scene) {
  const w = 24;
  const h = 20;
  const texture = canvas(scene, "exit", w * 2, h);
  if (!texture) return;
  const ctx = texture.getContext();
  for (let frame = 0; frame < 2; frame++) {
    const x = frame * w;
    ctx.fillStyle = COLOR.outline;
    ctx.fillRect(x + 1, 3, w - 2, h - 5);
    ctx.fillRect(x, 4, w, h - 7);
    ctx.fillStyle = COLOR.pale;
    ctx.fillRect(x + 2, 4, w - 4, h - 7);
    ctx.fillRect(x + 1, 5, w - 2, h - 9);
    ctx.fillStyle = COLOR.outline;
    drawText(ctx, "EXIT", x + 5, 8);
    const legs = frame ? [w / 2 - 5, w / 2 + 2] : [w / 2 - 3, w / 2];
    for (const leg of legs) ctx.fillRect(x + leg, h - 2, 2, 2);
    texture.add(frame, 0, x, 0, w, h);
  }
  texture.refresh();
}
