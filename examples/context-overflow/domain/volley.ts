// Where the extra shots of a volley go: one ahead of Hakui, one behind it that turns homing halfway there.
import type { Point } from "./cluster";

/** Hakui as a volley sees it: where it is, where it faces (each axis -1, 0 or 1) and its speed, 0 while it stands. */
export type Target = Point & { faceX: number; faceY: number; speed: number };

/** The third shot aims `behind` px behind Hakui, then homes for `ms`, turning `turn` radians per second at most. */
export const HOMING = { behind: 70, ms: 3000, turn: 2 } as const;
/** The second shot's speed, px/s: at Hakui's own 110 it could never meet one that walks across its path. */
export const LEAD_SPEED = 180;
// The least an extra shot passes beside Hakui, px, where it could otherwise fly on top of the first one.
const ASIDE = 40;

// Puts `out` `px` from `at` in the direction it faces.
function along(out: Point, at: Target, px: number) {
  const length = Math.hypot(at.faceX, at.faceY) || 1;
  out.x = at.x + (at.faceX / length) * px;
  out.y = at.y + (at.faceY / length) * px;
}

// Moves `out` until it lies ASIDE px or more off the line from `from` to Hakui, to `side` when it lies on that line.
function aside(out: Point, from: Point, at: Target, side: 1 | -1) {
  const length = Math.hypot(at.x - from.x, at.y - from.y) || 1;
  const nx = (from.y - at.y) / length;
  const ny = (at.x - from.x) / length;
  const off = (out.x - at.x) * nx + (out.y - at.y) * ny;
  if (Math.abs(off) >= ASIDE) return;
  const shift = (Math.abs(off) < 1 ? side : Math.sign(off)) * ASIDE - off;
  out.x += nx * shift;
  out.y += ny * shift;
}

/**
 * Puts `out` where the second shot, fired from `from`, meets Hakui if it walks on, or where Hakui will be after the
 * shot's `longest` seconds of flight when it cannot.
 */
export function lead(out: Point, from: Point, at: Target, longest: number) {
  if (!at.speed) {
    along(out, at, ASIDE);
    return aside(out, from, at, 1);
  }
  along(out, at, at.speed);
  const dx = at.x - from.x;
  const dy = at.y - from.y;
  // The seconds t at which |d + v t| = LEAD_SPEED t, the smaller root of a t^2 + 2 b t + c = 0.
  const a = at.speed ** 2 - LEAD_SPEED ** 2;
  const b = dx * (out.x - at.x) + dy * (out.y - at.y);
  const c = dx * dx + dy * dy;
  const root = Math.sqrt(b * b - a * c) - b;
  along(out, at, at.speed * (root > 0 ? Math.min(longest, c / root) : longest));
}

/** Puts `out` behind Hakui, away from where it faces. */
export function behind(out: Point, from: Point, at: Target) {
  along(out, at, -HOMING.behind);
  aside(out, from, at, -1);
}
