import type Phaser from "phaser";
import type { Blocks } from "../domain/blocks";

// A dodging enemy reappears this far from Hakui's centre, art px: next to it, outside its body.
const DODGE_GAP = 24;

/**
 * A ClassCastException's dodge: teleports `sprite` next to Hakui at x, y, on the side it came from, or a quarter turn
 * on while a block covers that spot: pushed out of the block, it could land on Hakui.
 */
export function dodge(blocks: Blocks, sprite: Phaser.GameObjects.Sprite, x: number, y: number) {
  const length = Math.hypot(sprite.x - x, sprite.y - y);
  // On Hakui's centre there is no side to keep: it steps out to the right.
  const dx = length ? ((sprite.x - x) / length) * DODGE_GAP : DODGE_GAP;
  const dy = length ? ((sprite.y - y) / length) * DODGE_GAP : 0;
  if (!blocks.covers(x + dx, y + dy)) sprite.setPosition(x + dx, y + dy);
  else if (!blocks.covers(x - dy, y + dx)) sprite.setPosition(x - dy, y + dx);
  else if (!blocks.covers(x - dx, y - dy)) sprite.setPosition(x - dx, y - dy);
  else sprite.setPosition(x + dy, y - dx);
}
