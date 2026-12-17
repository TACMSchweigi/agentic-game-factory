import type Phaser from "phaser";
import { bakeBlocks } from "./art/blocks";
import { bakeDrops } from "./art/drops";
import { bakeDump } from "./art/dump";
import { bakeEffects } from "./art/effects";
import { bakeFloor } from "./art/floor";
import { bakeIcons } from "./art/icons";
import { canvas, frames, Pixels } from "./art/pixels";
import { bakeSite } from "./art/site";
import type { EnemyKind } from "../domain/enemies";
import { drawText } from "./font";
import { COLOR } from "./tokens";

// The skills size their hit areas and scale their sprites by the textures' own measures.
export { ARC_RADIUS, BLAST_FRAMES, BLAST_RADIUS, FIELD_FRAMES, VIGNETTE } from "./art/effects";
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
  for (const kind of Object.keys(ENEMY_LOOKS) as EnemyKind[]) bakeEnemy(scene, kind, ENEMY_LOOKS[kind]);
  bakeEnemy(scene, "exit", EXIT_LOOK);
  bakeEnemy(scene, "dazed", DAZED_LOOK);
  bakeEffects(scene);
  bakeDump(scene);
  bakeIcons(scene);
  bakeDrops(scene);
}

function grid(rows: readonly string[]) {
  const sprite = new Pixels(rows[0].length, rows.length);
  sprite.rows(rows);
  return sprite;
}

type Look = { w: number; h: number; glyph: string; body: string; ink: string; scale?: number };

// Each exception's texture is keyed by its kind; w and h in art px.
const ENEMY_LOOKS: Record<EnemyKind, Look> = {
  npe: { w: 16, h: 16, glyph: "NPE", body: COLOR.error, ink: COLOR.ide },
  runtime: { w: 12, h: 12, glyph: "RT", body: COLOR.error, ink: COLOR.ide },
  checked: { w: 20, h: 18, glyph: "!", body: COLOR.ember, ink: COLOR.text },
  factory: { w: 28, h: 22, glyph: "{F}", body: COLOR.error, ink: COLOR.ide },
  ioob: { w: 20, h: 16, glyph: "IOB", body: COLOR.error, ink: COLOR.ide },
  classcast: { w: 20, h: 16, glyph: "(T)", body: COLOR.error, ink: COLOR.ide },
  soe: { w: 30, h: 26, glyph: "SOE", body: COLOR.error, ink: COLOR.ide, scale: 2 },
  oom: { w: 40, h: 34, glyph: "OOM", body: COLOR.ember, ink: COLOR.text, scale: 3 },
};
// System.exit(0), pale among the red exceptions: the one thing on the field that is not an exception.
const EXIT_LOOK: Look = { w: 24, h: 20, glyph: "EXIT", body: COLOR.pale, ink: COLOR.outline };

// A StackOverflowError after its last dash, pale while every hit on it counts double.
const DAZED_LOOK: Look = { ...ENEMY_LOOKS.soe, glyph: "x_x", body: COLOR.pale };

/** Bakes a 2-frame walking box with `look`'s glyph as texture `key`. */
function bakeEnemy(scene: Phaser.Scene, key: string, look: Look) {
  const { w, h, glyph, body, ink, scale = 1 } = look;
  const texture = canvas(scene, key, w * 2, h);
  if (!texture) return;
  const ctx = texture.getContext();
  for (let frame = 0; frame < 2; frame++) {
    const x = frame * w;
    ctx.fillStyle = COLOR.outline;
    ctx.fillRect(x + 1, 3, w - 2, h - 5);
    ctx.fillRect(x, 4, w, h - 7);
    ctx.fillStyle = body;
    ctx.fillRect(x + 2, 4, w - 4, h - 7);
    ctx.fillRect(x + 1, 5, w - 2, h - 9);
    ctx.fillStyle = ink;
    const left = x + Math.ceil((w - (glyph.length * 4 - 1) * scale) / 2);
    drawText(ctx, glyph, left, 3 + Math.floor((h - 5 - 5 * scale) / 2), scale);
    ctx.fillStyle = COLOR.outline;
    const legs = frame ? [w / 2 - 5, w / 2 + 2] : [w / 2 - 3, w / 2];
    for (const leg of legs) ctx.fillRect(x + leg, h - 2, 2, 2);
    texture.add(frame, 0, x, 0, w, h);
  }
  texture.refresh();
}
