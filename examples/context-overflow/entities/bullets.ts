import type Phaser from "phaser";
import type { Shot } from "../domain/enemies";

export const BULLET_CAPACITY = 64;
// A shot's contact radius, art px.
const BULLET_RADIUS = 3;

/**
 * Every enemy shot on the field: a pool of BULLET_CAPACITY sprites made once, walked by index. A shot flies straight
 * from where it was fired, never turning, until it hits Hakui or has flown its range.
 */
export class Bullets {
  readonly sprites: Phaser.GameObjects.Image[] = [];
  readonly alive = new Uint8Array(BULLET_CAPACITY);
  private readonly vx = new Float32Array(BULLET_CAPACITY);
  private readonly vy = new Float32Array(BULLET_CAPACITY);
  /** Ms of flight left. */
  private readonly left = new Float32Array(BULLET_CAPACITY);
  private readonly damage = new Float32Array(BULLET_CAPACITY);

  constructor(scene: Phaser.Scene) {
    for (let b = 0; b < BULLET_CAPACITY; b++)
      this.sprites.push(scene.add.image(0, 0, "bullet").setDepth(6).setVisible(false));
  }

  /** Fires `shot` from x, y toward tx, ty; nothing when the pool is full. */
  fire(x: number, y: number, tx: number, ty: number, shot: Shot) {
    const b = this.alive.indexOf(0);
    if (b < 0) return;
    const length = Math.hypot(tx - x, ty - y) || 1;
    this.alive[b] = 1;
    this.vx[b] = ((tx - x) / length) * shot.speed;
    this.vy[b] = ((ty - y) / length) * shot.speed;
    this.left[b] = (shot.range / shot.speed) * 1000;
    this.damage[b] = shot.damage;
    this.sprites[b].setPosition(x, y).setVisible(true);
  }

  /** Moves every shot for `ms`; the damage of a shot that reached Hakui's body at x, y of `radius`, or 0. */
  update(ms: number, x: number, y: number, radius: number) {
    const reach = (radius + BULLET_RADIUS) ** 2;
    let hit = 0;
    for (let b = 0; b < BULLET_CAPACITY; b++) {
      if (!this.alive[b]) continue;
      const sprite = this.sprites[b];
      sprite.x += (this.vx[b] * ms) / 1000;
      sprite.y += (this.vy[b] * ms) / 1000;
      this.left[b] -= ms;
      const touches = (sprite.x - x) ** 2 + (sprite.y - y) ** 2 <= reach;
      if (touches) hit = Math.max(hit, this.damage[b]);
      if (touches || this.left[b] <= 0) {
        this.alive[b] = 0;
        sprite.setVisible(false);
      }
    }
    return hit;
  }
}
