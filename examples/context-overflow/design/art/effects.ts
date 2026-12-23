import type Phaser from "phaser";
import { SKILLS } from "../../domain/skills";
import { COLOR } from "../tokens";
import { canvas, frames, Pixels } from "./pixels";

const ARC_SIZE = 64;
export const ARC_RADIUS = 28;
// The crescent is this many px thick in its middle and thins to 1 px at its tips.
const ARC_THICKNESS = 6;
// SED's flying swipe: thicker than Edit's, so it reads on its way across the field.
export const WAVE_RADIUS = 28;
const WAVE_THICKNESS = 11;
const WAVE_DEGREES = 170;

const BLAST_SIZE = 136;
export const BLAST_RADIUS = 66;
export const BLAST_FRAMES = 6;
// Per frame: the ring's outer edge, its body, the fill inside, and whether the frame is dithered as it fades.
const BLAST_LOOK: readonly (readonly [string, string, string, boolean])[] = [
  [COLOR.white, COLOR.flash, COLOR.flash, false],
  [COLOR.flash, COLOR.spark, COLOR.spark, true],
  [COLOR.spark, COLOR.hakuiLight, "", false],
  [COLOR.hakuiLight, COLOR.hakui, "", false],
  [COLOR.hakui, COLOR.error, "", false],
  [COLOR.error, COLOR.ember, "", true],
];
// Bash's burning field is BLAST_RADIUS wide like the blast it follows; its frames swap so the embers flicker.
export const FIELD_FRAMES = 2;

/**
 * Bakes the flat textures of the skills, "pixel", "beam", "arc-1".."arc-5", "wave", "blast" and "field", and an
 * IndexOutOfBoundsException's "bullet" and "bullet-homing".
 */
export function bakeEffects(scene: Phaser.Scene) {
  bakePixel(scene);
  bakeBullet(scene, "bullet", COLOR.error);
  bakeBullet(scene, "bullet-homing", COLOR.spark);
  bakeBeam(scene);
  bakeVignette(scene);
  SKILLS.edit.power.forEach((degrees, i) =>
    frames(scene, `arc-${i + 1}`, [arc(degrees, ARC_RADIUS, ARC_THICKNESS)]),
  );
  frames(scene, "wave", [arc(WAVE_DEGREES, WAVE_RADIUS, WAVE_THICKNESS)]);
  frames(
    scene,
    "blast",
    Array.from({ length: BLAST_FRAMES }, (_, frame) => blast(frame)),
  );
  frames(
    scene,
    "field",
    Array.from({ length: FIELD_FRAMES }, (_, frame) => field(frame)),
  );
}

function bakeBullet(scene: Phaser.Scene, key: string, color: string) {
  const bullet = new Pixels(6, 6);
  bullet.rect(1, 1, 4, 4, color);
  frames(scene, key, [bullet.outline(COLOR.outline)]);
}

function bakePixel(scene: Phaser.Scene) {
  const texture = canvas(scene, "pixel", 1, 1);
  if (!texture) return;
  texture.getContext().fillStyle = COLOR.white;
  texture.getContext().fillRect(0, 0, 1, 1);
  texture.refresh();
}

// Grep's beam: a white core row between two grey rows, so a tinted beam keeps a bright centre.
function bakeBeam(scene: Phaser.Scene) {
  const beam = new Pixels(1, 3);
  beam.set(0, 0, COLOR.dim);
  beam.set(0, 1, COLOR.white);
  beam.set(0, 2, COLOR.dim);
  frames(scene, "beam", [beam]);
}

export const VIGNETTE = { width: 240, height: 135 };

// The hurt vignette, a quarter of the 960x540 grid: error red rising toward the edges in four hard steps.
function bakeVignette(scene: Phaser.Scene) {
  const { width, height } = VIGNETTE;
  const texture = canvas(scene, "vignette", width, height);
  if (!texture) return;
  const ctx = texture.getContext();
  ctx.fillStyle = COLOR.error;
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      const d = Math.hypot((x + 0.5) / width - 0.5, (y + 0.5) / height - 0.5) * 2;
      const step = Math.floor((d - 0.75) * 12);
      if (step < 1) continue;
      ctx.globalAlpha = Math.min(4, step) / 4;
      ctx.fillRect(x, y, 1, 1);
    }
  ctx.globalAlpha = 1;
  texture.refresh();
}

/** Edit's and SED's swipe: a crescent facing +x, `degrees` wide, its leading outer edge white and its inside grey. */
function arc(degrees: number, radius: number, thick: number) {
  const half = degrees / 2;
  return new Pixels(ARC_SIZE, ARC_SIZE)
    .each(ARC_SIZE / 2, ARC_SIZE / 2, (dx, dy) => {
      const along = Math.abs((Math.atan2(dy, dx) * 180) / Math.PI) / half;
      if (along > 1) return undefined;
      const thickness = 1 + (thick - 1) * (1 - along * along);
      const depth = radius - Math.hypot(dx, dy);
      if (depth < 0 || depth > thickness) return undefined;
      if (depth < 1.5) return COLOR.white;
      return depth < thickness / 2 + 1 ? COLOR.pale : COLOR.dim;
    })
    .outline(COLOR.outline);
}

/** One frame of Bash's explosion: a ring that eases out to BLAST_RADIUS and cools from white to ember. */
function blast(frame: number) {
  const progress = (frame + 1) / BLAST_FRAMES;
  const radius = BLAST_RADIUS * (1 - (1 - progress) ** 2);
  const thickness = 2 + 8 * (1 - progress);
  const [edge, body, fill, dither] = BLAST_LOOK[frame];
  const centre = BLAST_SIZE / 2;
  return new Pixels(BLAST_SIZE, BLAST_SIZE).each(centre, centre, (dx, dy) => {
    const depth = radius - Math.hypot(dx, dy);
    if (depth < 0) return undefined;
    // A 1-bit fade: every other pixel, in a checkerboard.
    if (dither && (Math.floor(dx + centre) + Math.floor(dy + centre)) % 2 === 1) return undefined;
    if (depth < 1.5) return edge;
    if (depth < thickness) return body;
    return fill || undefined;
  });
}

/**
 * One frame of Bash's burning field: a dithered ember disc with an error-red rim and scattered sparks; each frame
 * scatters its sparks and holes differently.
 */
function field(frame: number) {
  const centre = BLAST_SIZE / 2;
  return new Pixels(BLAST_SIZE, BLAST_SIZE).each(centre, centre, (dx, dy) => {
    const depth = BLAST_RADIUS - Math.hypot(dx, dy);
    if (depth < 0) return undefined;
    const x = Math.floor(dx + centre);
    const y = Math.floor(dy + centre);
    const noise = (((x * 73) ^ (y * 151) ^ (frame * 97)) * 2654435761) >>> 24;
    if (depth < 1.5) return (x + y + frame) % 2 ? COLOR.error : undefined;
    if (noise < 6) return COLOR.flash;
    if (noise < 20) return COLOR.spark;
    // A 1-bit glow: a quarter of the pixels inside, so the floor and the enemies stay readable through it.
    return (x % 2) + ((y + frame) % 2) === 0 ? COLOR.ember : undefined;
  });
}
