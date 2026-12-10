import type Phaser from "phaser";
import { DROP_KINDS, DROP_LABEL, type DropKind } from "../../domain/drops";
import { drawText, GLYPH_W } from "../font";
import { COLOR } from "../tokens";
import { canvas, frames, Pixels } from "./pixels";

const ICONS: Record<DropKind, readonly string[]> = {
  hotfix: [
    "...GGG...",
    "...GGG...",
    "...GGG...",
    "GGGGGGGGG",
    "GGGWGGGGG",
    "GGGGGGGGG",
    "...GGG...",
    "...GGG...",
    "...GGG...",
  ],
  pull: [
    "...BBB...",
    "...BBB...",
    "...BBB...",
    ".BBBBBBB.",
    "..BBBBB..",
    "...BBB...",
    "B...B...B",
    "B.......B",
    "BBBBBBBBB",
  ],
  kill: [
    "..WWWWW..",
    ".WWWWWWW.",
    "WWWWWWWWW",
    "WW..W..WW",
    "WW..W..WW",
    "WWWWWWWWW",
    ".WWW.WWW.",
    "..W.W.W..",
    "..WWWWW..",
  ],
  release: [
    ".........",
    ".YYYYYYY.",
    "YLLLLLLLY",
    "YYYYWYYYY",
    "YNNNWNNNY",
    "YNNNNNNNY",
    "YNNNNNNNY",
    "YYYYYYYYY",
    ".........",
  ],
};
const LABEL_COLOR: Record<DropKind, string> = {
  hotfix: COLOR.up,
  pull: COLOR.token,
  kill: COLOR.white,
  release: COLOR.spark,
};
const INK: Record<string, string> = {
  G: COLOR.up,
  B: COLOR.token,
  W: COLOR.white,
  Y: COLOR.spark,
  L: COLOR.flash,
  N: COLOR.hakuiDark,
  o: COLOR.outline,
  y: COLOR.pale,
};
// Wide enough for "GIT PULL" and its shadow.
const DROP_W = 34;
const DROP_H = 17;

// The RELEASE chest of the opening animation: gold bands on dark wood, frame 1 with the lid up and light inside.
const CHEST_BODY = [
  "oYNNNNNNNyyNNNNNNNYo",
  "oYNNNNNNyooyNNNNNNYo",
  "oYNNNNNNNyyNNNNNNNYo",
  "oYNNNNNNNNNNNNNNNNYo",
  "oYYYYYYYYYYYYYYYYYYo",
  "oooooooooooooooooooo",
];
const CHEST_CLOSED = [
  "....................",
  "....................",
  "....................",
  "..oooooooooooooooo..",
  ".oLLLLLLLLLLLLLLLLo.",
  "oLYYYYYYYYYYYYYYYYLo",
  "oLYNNNNNNNNNNNNNNYLo",
  "oYYYYYYYYyyYYYYYYYYo",
  "oooooooooooooooooooo",
  ...CHEST_BODY,
];
const CHEST_OPEN = [
  ".oooooooooooooooooo.",
  "oYNNNNNNNNNNNNNNNNYo",
  "oYNNNNNNNNNNNNNNNNYo",
  "oYYYYYYYYYYYYYYYYYYo",
  "oooooooooooooooooooo",
  "oWWWWWWWWWWWWWWWWWWo",
  "oLWWWWWWWWWWWWWWWWLo",
  "oYLLLLLLLLLLLLLLLLYo",
  "oooooooooooooooooooo",
  ...CHEST_BODY,
];
const RAYS_SIZE = 96;
const RAYS = 12;

/** Bakes "drops" (one frame per DROP_KINDS entry: icon over its label), "chest" (closed, open) and "rays". */
export function bakeDrops(scene: Phaser.Scene) {
  bakeItems(scene);
  frames(scene, "chest", [ink(CHEST_CLOSED), ink(CHEST_OPEN)]);
  frames(scene, "rays", [rays()]);
}

function ink(
  rows: readonly string[],
  x = 0,
  y = 0,
  into = new Pixels(rows[0].length + 2 * x, rows.length + 2 * y),
) {
  rows.forEach((row, dy) =>
    Array.from(row).forEach((char, dx) => {
      if (INK[char]) into.set(x + dx, y + dy, INK[char]);
    }),
  );
  return into;
}

function bakeItems(scene: Phaser.Scene) {
  const texture = canvas(scene, "drops", DROP_W * DROP_KINDS.length, DROP_H);
  if (!texture) return;
  const ctx = texture.getContext();
  DROP_KINDS.forEach((kind, i) => {
    const x = i * DROP_W;
    ink(ICONS[kind], 1, 1)
      .outline(COLOR.outline)
      .draw(ctx, x + Math.floor((DROP_W - 11) / 2), 0);
    const label = DROP_LABEL[kind];
    const left = x + Math.floor((DROP_W - (label.length * (GLYPH_W + 1) - 1)) / 2);
    // A dark copy one pixel down and right keeps the label readable on the floor's code.
    ctx.fillStyle = COLOR.outline;
    drawText(ctx, label, left + 1, 12);
    ctx.fillStyle = LABEL_COLOR[kind];
    drawText(ctx, label, left, 11);
    texture.add(i, 0, x, 0, DROP_W, DROP_H);
  });
  texture.refresh();
}

// White wedges fading out at the rim, every other pixel past half radius: tinted by the chest's rarity and spun.
function rays() {
  const r = RAYS_SIZE / 2;
  return new Pixels(RAYS_SIZE, RAYS_SIZE).each(r, r, (dx, dy) => {
    const d = Math.hypot(dx, dy);
    const wedge = Math.floor(((Math.atan2(dy, dx) + Math.PI) / (2 * Math.PI)) * RAYS * 2);
    if (d > r || wedge % 2) return undefined;
    if (d > r / 2 && (Math.floor(dx) + Math.floor(dy)) % 2) return undefined;
    return COLOR.white;
  });
}
