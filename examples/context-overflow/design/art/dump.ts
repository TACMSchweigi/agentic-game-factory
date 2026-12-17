import type Phaser from "phaser";
import { DUMP } from "../../domain/heap";
import { mix } from "../../domain/random";
import { drawText } from "../font";
import { COLOR } from "../tokens";
import { canvas, frames, Pixels } from "./pixels";

export const DUMP_FRAMES = 10;
/** What a heap dump throws out, one frame of "bytes" each. */
export const BYTES = ["0xFF", "00", "null", "{}", "0xCA", "FE", "42", "1"] as const;

const SIZE = 2 * DUMP.radius + 8;
const CENTRE = SIZE / 2;
// The heap bursts into pages of this many px, so the explosion breaks up in squares and not like Bash's smooth ring.
const PAGE = 6;
const RAYS = 14;
// The colours a page cools through.
const HEAT = [COLOR.white, COLOR.flash, COLOR.spark, COLOR.hakuiLight, COLOR.hakui, COLOR.error, COLOR.ember];

/** Bakes a heap dump's warning, "dump-ring" and "dump-disc", its explosion "dump" and the "bytes" it throws out. */
export function bakeDump(scene: Phaser.Scene) {
  const circle = (paint: (depth: number, x: number, y: number) => string | undefined) =>
    new Pixels(SIZE, SIZE).each(CENTRE, CENTRE, (dx, dy) =>
      paint(DUMP.radius - Math.hypot(dx, dy), Math.floor(dx + CENTRE), Math.floor(dy + CENTRE)),
    );
  frames(scene, "dump-ring", [circle((depth) => (depth >= 0 && depth < 2 ? COLOR.error : undefined))]);
  frames(scene, "dump-disc", [
    circle((depth, x, y) => {
      if (depth < 0) return undefined;
      if (depth < 2) return COLOR.spark;
      return (x + y) % 2 ? undefined : COLOR.error;
    }),
  ]);
  frames(
    scene,
    "dump",
    Array.from({ length: DUMP_FRAMES }, (_, frame) => explosion(frame)),
  );
  bakeBytes(scene);
}

/** One frame: a white flash with rays, then a shock ring running out ahead of pages that cool, thin out and go. */
function explosion(frame: number) {
  const progress = frame / (DUMP_FRAMES - 1);
  const front = DUMP.radius * (1 - 0.75 * (1 - progress) ** 3);
  return new Pixels(SIZE, SIZE).each(CENTRE, CENTRE, (dx, dy) => {
    const distance = Math.hypot(dx, dy);
    if (distance > DUMP.radius) return undefined;
    if (frame < 3 && ray(dx, dy, distance, front * 1.6)) return frame ? COLOR.spark : COLOR.white;
    if (distance > front) return undefined;
    if (front - distance < 4 * (1 - progress) + 1)
      return progress < 0.5 ? COLOR.white : HEAT[2 + Math.floor(progress * 4)];
    return page(dx, dy, distance / front, progress);
  });
}

/** Whether dx, dy lies on one of the flash's RAYS, which taper to a point at `reach`. */
function ray(dx: number, dy: number, distance: number, reach: number) {
  const turn = ((Math.atan2(dy, dx) / (Math.PI * 2) + 1) * RAYS) % 1;
  return distance < reach && Math.abs(turn - 0.5) < 0.22 * (1 - distance / reach);
}

/** The colour of the heap page at dx, dy, `out` of the way to the front, or undefined once it burnt out. */
function page(dx: number, dy: number, out: number, progress: number) {
  const x = Math.floor(dx + CENTRE);
  const y = Math.floor(dy + CENTRE);
  const noise = mix(Math.floor(x / PAGE) * 7919 + Math.floor(y / PAGE) * 104729);
  // Pages near the centre burn out first, so the hole grows from inside.
  if (noise < progress * 1.5 - out * 0.5) return undefined;
  if (progress > 0.2 && (x % PAGE === 0 || y % PAGE === 0)) return undefined;
  const heat = progress * 5 + (1 - out) * 1.5 * progress + noise * 1.5;
  return HEAT[Math.min(HEAT.length - 1, Math.floor(heat))];
}

function bakeBytes(scene: Phaser.Scene) {
  const [w, h] = [16, 6];
  const texture = canvas(scene, "bytes", w * BYTES.length, h);
  if (!texture) return;
  const ctx = texture.getContext();
  ctx.fillStyle = COLOR.white;
  BYTES.forEach((text, n) => {
    drawText(ctx, text, n * w + Math.floor((w - text.length * 4 + 1) / 2), 0);
    texture.add(n, 0, n * w, 0, w, h);
  });
  texture.refresh();
}
