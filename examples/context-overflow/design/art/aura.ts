import type Phaser from "phaser";
import { COLOR } from "../tokens";
import { frames, Pixels } from "./pixels";

/** LONG THINK's glow grows by one frame a quarter. */
export const GLOW_FRAMES = 4;
/** TRY/CATCH's shield: frame 0 whole, the others breaking apart. */
export const SHIELD_FRAMES = 4;

const SIZE = 48;
const GLOW_RADIUS = 11;
const GLOW_STEP = 3;
const SHIELD_RADIUS = 13;

/** Bakes what shows around Hakui: "glow" and "shield". */
export function bakeAura(scene: Phaser.Scene) {
  frames(
    scene,
    "glow",
    Array.from({ length: GLOW_FRAMES }, (_, frame) => glow(frame)),
  );
  frames(
    scene,
    "shield",
    Array.from({ length: SHIELD_FRAMES }, (_, frame) => shield(frame)),
  );
}

/** A violet disc in a solid rim, a quarter of its pixels filled, so Hakui stands out and the floor reads through. */
function glow(frame: number) {
  const radius = GLOW_RADIUS + frame * GLOW_STEP;
  return new Pixels(SIZE, SIZE).each(SIZE / 2, SIZE / 2, (dx, dy) => {
    const depth = radius - Math.hypot(dx, dy);
    if (depth < 0) return undefined;
    if (depth < 1.2) return COLOR.violetLight;
    return Math.floor(dx) % 2 || Math.floor(dy) % 2 ? undefined : COLOR.violet;
  });
}

/** A blue ring with a white glint; it breaks into eight arcs that fly outward and shorten. */
function shield(frame: number) {
  const radius = SHIELD_RADIUS + frame * 3;
  return new Pixels(SIZE, SIZE).each(SIZE / 2, SIZE / 2, (dx, dy) => {
    const depth = radius - Math.hypot(dx, dy);
    if (depth < 0 || depth > 1.8) return undefined;
    const turn = Math.atan2(dy, dx) / (2 * Math.PI) + 1;
    if (frame && (turn * 8) % 1 > 0.8 - frame * 0.2) return undefined;
    return frame || (dx < -2 && dy < -2) ? COLOR.white : COLOR.token;
  });
}
