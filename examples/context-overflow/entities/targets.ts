// Which live enemy is where: what touches Hakui or a drone, and what a shot aims at.
import { HEIGHT, WIDTH } from "../design/tokens";
import { ENEMIES } from "../domain/enemies";
import type { Enemies } from "./enemies";

/** Whether enemy `i` is live and touches a circle at x, y of `radius`. */
function touches(enemies: Enemies, i: number, x: number, y: number, radius: number) {
  if (!enemies.alive[i]) return false;
  const reach = radius + ENEMIES[enemies.kinds[i]].radius;
  return (enemies.sprites[i].x - x) ** 2 + (enemies.sprites[i].y - y) ** 2 <= reach ** 2;
}

/**
 * Pool index of the live enemy touching a circle at x, y of `radius` that hurts most, a stunning one winning a tie,
 * or -1: an NPE stacked on Hakui never hides a CheckedException's stun.
 */
export function strongest(enemies: Enemies, x: number, y: number, radius: number) {
  let best = -1;
  for (let i = 0; i < enemies.alive.length; i++) {
    if (!touches(enemies, i, x, y, radius)) continue;
    const stats = ENEMIES[enemies.kinds[i]];
    const top = best < 0 ? undefined : ENEMIES[enemies.kinds[best]];
    if (!top || stats.damage > top.damage || (stats.damage === top.damage && stats.stuns && !top.stuns))
      best = i;
  }
  return best;
}

/** Pool index of the first live enemy touching a circle at x, y of `radius`, or -1. */
export function touching(enemies: Enemies, x: number, y: number, radius: number) {
  for (let i = 0; i < enemies.alive.length; i++) if (touches(enemies, i, x, y, radius)) return i;
  return -1;
}

/**
 * Pool index of the live enemy nearest to x, y within `range` that `skip` does not mark, or -1; only those on
 * screen, which the camera centres on x, y: Grep shoots only what the player can see.
 */
export function nearest(enemies: Enemies, x: number, y: number, range: number, skip: Uint8Array) {
  let best = -1;
  let bestD2 = range * range;
  for (let i = 0; i < enemies.alive.length; i++) {
    if (!enemies.alive[i] || skip[i]) continue;
    const dx = enemies.sprites[i].x - x;
    const dy = enemies.sprites[i].y - y;
    const d2 = dx * dx + dy * dy;
    if (d2 > bestD2 || Math.abs(dx) > WIDTH / 2 || Math.abs(dy) > HEIGHT / 2) continue;
    best = i;
    bestD2 = d2;
  }
  return best;
}
