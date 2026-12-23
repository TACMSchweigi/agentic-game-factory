import Phaser from "phaser";
import type { Point } from "../domain/cluster";
import type { Shot } from "../domain/enemies";
import { behind, HOMING, lead, LEAD_SPEED, type Target } from "../domain/volley";

export const BULLET_CAPACITY = 256;
// A shot's contact radius, art px.
const BULLET_RADIUS = 3;
// A homing shot fades over its last ms, so it does not vanish in front of Hakui.
const FADE_MS = 400;

/**
 * Every enemy shot on the field: a pool of BULLET_CAPACITY sprites made once, walked by index. A shot flies straight
 * until it hits Hakui or has flown its range; a homing one turns after Hakui for its last HOMING.ms.
 */
export class Bullets {
  readonly sprites: Phaser.GameObjects.Image[] = [];
  readonly alive = new Uint8Array(BULLET_CAPACITY);
  private readonly vx = new Float32Array(BULLET_CAPACITY);
  private readonly vy = new Float32Array(BULLET_CAPACITY);
  /** Ms of flight left. */
  private readonly left = new Float32Array(BULLET_CAPACITY);
  private readonly damage = new Float32Array(BULLET_CAPACITY);
  private readonly homing = new Uint8Array(BULLET_CAPACITY);
  private readonly aim = { x: 0, y: 0 };

  constructor(scene: Phaser.Scene) {
    for (let b = 0; b < BULLET_CAPACITY; b++)
      this.sprites.push(scene.add.image(0, 0, "bullet").setDepth(6).setVisible(false));
  }

  /** Fires `shot` from `from` at Hakui, and from its `volley` second on one ahead of it and a homing one behind it. */
  shoot(from: Point, at: Target, shot: Shot, seconds: number) {
    this.fire(from, at, shot, false);
    if (seconds < (shot.volley ?? Infinity)) return;
    lead(this.aim, from, at, shot.range / shot.speed);
    this.fire(from, this.aim, shot, false, LEAD_SPEED);
    behind(this.aim, from, at);
    this.fire(from, this.aim, shot, true);
  }

  /** Fires `shot` from `from` toward `to` at `speed`, `homing` or straight; nothing when the pool is full. */
  private fire(from: Point, to: Point, shot: Shot, homing: boolean, speed = shot.speed) {
    const b = this.alive.indexOf(0);
    if (b < 0) return;
    const length = Math.hypot(to.x - from.x, to.y - from.y) || 1;
    this.alive[b] = 1;
    this.vx[b] = ((to.x - from.x) / length) * speed;
    this.vy[b] = ((to.y - from.y) / length) * speed;
    this.homing[b] = homing ? 1 : 0;
    this.left[b] = homing ? (length / 2 / shot.speed) * 1000 + HOMING.ms : (shot.range / shot.speed) * 1000;
    this.damage[b] = shot.damage;
    this.sprites[b]
      .setTexture(homing ? "bullet-homing" : "bullet")
      .setAlpha(1)
      .setPosition(from.x, from.y)
      .setVisible(true);
  }

  /** Moves every shot for `ms`; the damage of a shot that reached Hakui's body at x, y of `radius`, or 0. */
  update(ms: number, x: number, y: number, radius: number) {
    const reach = (radius + BULLET_RADIUS) ** 2;
    let hit = 0;
    for (let b = 0; b < BULLET_CAPACITY; b++) {
      if (!this.alive[b]) continue;
      const sprite = this.sprites[b];
      if (this.homing[b] && this.left[b] <= HOMING.ms) this.home(b, ms, x, y);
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

  /** Turns homing shot `b` toward x, y for `ms`. */
  private home(b: number, ms: number, x: number, y: number) {
    const sprite = this.sprites[b];
    const speed = Math.hypot(this.vx[b], this.vy[b]);
    const toward = Math.atan2(y - sprite.y, x - sprite.x);
    const angle = Phaser.Math.Angle.RotateTo(
      Math.atan2(this.vy[b], this.vx[b]),
      toward,
      (HOMING.turn * ms) / 1000,
    );
    this.vx[b] = Math.cos(angle) * speed;
    this.vy[b] = Math.sin(angle) * speed;
    sprite.setAlpha(Math.min(1, this.left[b] / FADE_MS));
  }
}
