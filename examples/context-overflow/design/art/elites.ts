import type Phaser from "phaser";
import { drawText } from "../font";
import { COLOR } from "../tokens";
import { canvas, Pixels } from "./pixels";

type Label = { text: string; x: number; y: number; ink: string; scale: number };
type Drawing = { sprite: Pixels; labels: readonly Label[] };

/** Bakes the elites, 2 frames each: "soe", its daze "dazed", and "oom". */
export function bakeElites(scene: Phaser.Scene) {
  bakeFrames(scene, "soe", [tower(0, false), tower(1, false)]);
  bakeFrames(scene, "dazed", [tower(0, true), tower(1, true)]);
  bakeFrames(scene, "oom", [chip(0), chip(1)]);
}

function bakeFrames(scene: Phaser.Scene, key: string, drawings: readonly Drawing[]) {
  const { width, height } = drawings[0].sprite;
  const texture = canvas(scene, key, width * drawings.length, height);
  if (!texture) return;
  const ctx = texture.getContext();
  drawings.forEach(({ sprite, labels }, frame) => {
    const left = frame * width;
    sprite.draw(ctx, left);
    for (const { text, x, y, ink, scale } of labels) {
      ctx.fillStyle = ink;
      drawText(ctx, text, left + x, y, scale);
    }
    texture.add(frame, 0, left, 0, width, height);
  });
  texture.refresh();
}

const TOWER = { w: 36, h: 38 };
// The stack frames under the head, top to bottom: each wider than the one above, calling the same method again.
const PLATES = [
  { y: 14, w: 22, body: COLOR.ember, ink: COLOR.text },
  { y: 21, w: 26, body: COLOR.error, ink: COLOR.ide },
  { y: 28, w: 30, body: COLOR.ember, ink: COLOR.text },
];
const PLATE_H = 7;
// How far the head and each plate lean to one side in a frame; the other frame leans the other way.
const LEAN = [-2, 1, -1, 0];
const DAZED_LEAN = [4, -3, 2, 0];

/** A StackOverflowError: a swaying tower of stack frames with an angry head, sparks flying off its top. */
function tower(frame: number, dazed: boolean): Drawing {
  const sprite = new Pixels(TOWER.w, TOWER.h);
  const way = frame ? -1 : 1;
  const lean = dazed ? DAZED_LEAN : LEAN;
  const centre = TOWER.w / 2;
  const labels: Label[] = [];
  PLATES.forEach(({ y, w, body, ink }, n) => {
    const x = centre - w / 2 + lean[n + 1] * way;
    sprite.rect(x, y, w, PLATE_H - 1, dazed ? COLOR.pale : body);
    labels.push({ text: "SOE", x: x + w / 2 - 5, y: y + 1, ink: dazed ? COLOR.dim : ink, scale: 1 });
  });
  for (const x of frame ? [9, 23] : [11, 21]) sprite.rect(x, 35, 4, 2, dazed ? COLOR.dim : COLOR.ember);
  const x = centre - 9 + lean[0] * way;
  sprite.rect(x, 4, 18, 9, dazed ? COLOR.pale : COLOR.error);
  sprite.rect(x + 1, 3, 16, 1, dazed ? COLOR.pale : COLOR.error);
  sprite.outline(COLOR.outline);
  if (dazed) dizzy(sprite, x);
  else angry(sprite, x);
  // After the outline, so the sparks stay single glowing pixels.
  for (const [dx, y] of frame
    ? [
        [2, 1],
        [9, 0],
        [15, 2],
      ]
    : [
        [4, 0],
        [11, 1],
        [17, 0],
      ])
    sprite.set(x + dx, y, dazed ? COLOR.token : COLOR.spark);
  return { sprite, labels };
}

/** Slanted brows, glaring eyes and bared teeth on the head at `x`. */
function angry(sprite: Pixels, x: number) {
  for (const [eye, brow] of [
    [3, 1],
    [11, -1],
  ]) {
    sprite.rect(x + eye, 6, 4, 3, COLOR.white);
    sprite.rect(x + eye + (brow > 0 ? 2 : 0), 7, 2, 2, COLOR.outline);
    for (let n = 0; n < 4; n++)
      sprite.set(x + eye + n, 5 + Math.floor((brow > 0 ? n : 3 - n) / 2), COLOR.outline);
  }
  sprite.rect(x + 4, 10, 10, 2, COLOR.outline);
  for (let n = 4; n < 14; n += 2) sprite.set(x + n, 10, COLOR.white);
}

/** Crossed-out eyes and an open mouth on the head at `x`. */
function dizzy(sprite: Pixels, x: number) {
  for (const eye of [3, 12])
    for (let n = 0; n < 3; n++) {
      sprite.set(x + eye + n, 5 + n, COLOR.outline);
      sprite.set(x + eye + n, 7 - n, COLOR.outline);
    }
  sprite.rect(x + 7, 10, 4, 2, COLOR.outline);
}

const CHIP = { w: 46, h: 40 };

/** An OutOfMemoryError: a bloated memory chip on gold pins, chewing the tokens it eats. */
function chip(frame: number): Drawing {
  const sprite = new Pixels(CHIP.w, CHIP.h);
  for (let n = 0; n < 5; n++) {
    sprite.rect(1, 9 + n * 5, 3, 2, COLOR.spark);
    sprite.rect(CHIP.w - 4, 9 + n * 5, 3, 2, COLOR.spark);
  }
  // It waddles: every other pin lifts.
  for (let n = 0; n < 6; n++) sprite.rect(7 + n * 6, 34, 3, (n + frame) % 2 ? 4 : 2, COLOR.spark);
  sprite.rect(6, 2, CHIP.w - 12, 32, COLOR.ember);
  sprite.rect(4, 4, CHIP.w - 8, 28, COLOR.ember);
  sprite.rect(6, 2, CHIP.w - 12, 2, COLOR.error);
  sprite.rect(4, 4, 2, 26, COLOR.error);
  sprite.outline(COLOR.outline);
  // The notch that marks a chip's first pin.
  sprite.rect(CHIP.w / 2 - 3, 2, 6, 2, COLOR.outline);
  for (const x of [8, CHIP.w - 14]) {
    sprite.rect(x, 16, 6, 4, COLOR.spark);
    sprite.rect(x + 2, 17, 2, 3, COLOR.outline);
    sprite.rect(x, 15, 6, 1, COLOR.outline);
  }
  mouth(sprite, frame ? 24 : 21, frame ? 5 : 10);
  return { sprite, labels: [{ text: "OOM", x: CHIP.w / 2 - 11, y: 5, ink: COLOR.text, scale: 2 }] };
}

/** A toothed mouth `height` px high at `y`, tokens glowing inside while it is open. */
function mouth(sprite: Pixels, y: number, height: number) {
  const [x, w] = [10, CHIP.w - 20];
  sprite.rect(x, y, w, height, COLOR.outline);
  if (height > 6)
    for (let n = 0; n < 5; n++) sprite.rect(x + 3 + n * 4 + (n % 2), y + 4 + (n % 2), 2, 2, COLOR.token);
  for (let n = 0; n < w; n += 4) {
    sprite.rect(x + n, y, 2, 2, COLOR.white);
    if (n + 2 < w) sprite.rect(x + n + 2, y + height - 2, 2, 2, COLOR.white);
  }
}
