import type Phaser from "phaser";
import { distance2 } from "../domain/cluster";

export const TOKEN_CAPACITY = 300;
// A dropped token lands up to this many art px off the kill, so a swarm's drops do not stack into one sprite.
const SCATTER = 6;
// A pulled token starts slow and accelerates, so it falls straight in rather than orbiting a running Hakui
// (110 px/s at the start, about 250 px/s with every speed upgrade).
const PULL_START = 60;
const PULL_ACCELERATION = 600;
const PULL_MAX = 420;
const COLLECT_RADIUS = 8;
// A GC pause merges idle tokens this many art px apart, about one swarm's drops.
const GARBAGE_RADIUS = 32;
/** A token worth this many shows at twice the size: drops that found the pool full went into it. */
export const BIG = 10;

/**
 * Every token on the field: a pool of TOKEN_CAPACITY sprites made once, walked by index. A slot is live while
 * `alive[i]` and is worth `value[i]` XP; once within the pickup radius it stays `pulled` until collected.
 */
export class Tokens {
  readonly sprites: Phaser.GameObjects.Sprite[] = [];
  readonly alive = new Uint8Array(TOKEN_CAPACITY);
  readonly value = new Float32Array(TOKEN_CAPACITY);
  readonly pulled = new Uint8Array(TOKEN_CAPACITY);
  private readonly speed = new Float32Array(TOKEN_CAPACITY);
  // The token flying to an OutOfMemoryError, or -1.
  private prey = -1;

  constructor(scene: Phaser.Scene) {
    for (let i = 0; i < TOKEN_CAPACITY; i++)
      this.sprites.push(scene.add.sprite(0, 0, "token").setDepth(4).setActive(false).setVisible(false));
  }

  /** Puts one token worth `count` near x, y; with the pool full, its value goes into the nearest token instead. */
  drop(x: number, y: number, count: number) {
    let slot = -1;
    for (let i = 0; i < TOKEN_CAPACITY && slot < 0; i++) if (!this.alive[i]) slot = i;
    if (slot < 0) return this.merge(x, y, count);
    this.alive[slot] = 1;
    this.value[slot] = count;
    this.pulled[slot] = 0;
    this.speed[slot] = 0;
    const dx = (Math.random() - 0.5) * 2 * SCATTER;
    const dy = (Math.random() - 0.5) * 2 * SCATTER;
    this.sprites[slot]
      .setPosition(x + dx, y + dy)
      .setScale(count >= BIG ? 2 : 1)
      .setActive(true)
      .setVisible(true);
  }

  /** Adds `count` to the live token nearest to x, y, which grows once it is worth BIG. */
  private merge(x: number, y: number, count: number) {
    let nearest = 0;
    let best = Infinity;
    for (let i = 0; i < TOKEN_CAPACITY; i++) {
      const d2 = (this.sprites[i].x - x) ** 2 + (this.sprites[i].y - y) ** 2;
      if (d2 >= best) continue;
      nearest = i;
      best = d2;
    }
    this.grow(nearest, count);
  }

  /** Adds `count` XP to token `i`, which shows at twice the size once it is worth BIG. */
  private grow(i: number, count: number) {
    this.value[i] += count;
    if (this.value[i] >= BIG) this.sprites[i].setScale(2);
  }

  /** Pulls tokens within `pickupRadius` toward x, y for `ms`; the XP of the tokens collected this frame. */
  update(ms: number, x: number, y: number, pickupRadius: number) {
    const seconds = ms / 1000;
    const reach = pickupRadius * pickupRadius;
    let collected = 0;
    for (let i = 0; i < TOKEN_CAPACITY; i++) {
      if (!this.alive[i]) continue;
      const sprite = this.sprites[i];
      const dx = x - sprite.x;
      const dy = y - sprite.y;
      const d2 = dx * dx + dy * dy;
      if (!this.pulled[i] && d2 <= reach) {
        this.pulled[i] = 1;
        this.speed[i] = PULL_START;
      }
      if (!this.pulled[i]) continue;
      if (this.fly(i, dx, dy, seconds) <= COLLECT_RADIUS) collected += this.collect(i);
    }
    return collected;
  }

  /** Moves token `i` for `seconds` toward a point dx, dy away; the distance left. */
  private fly(i: number, dx: number, dy: number, seconds: number) {
    this.speed[i] = Math.min(PULL_MAX, this.speed[i] + PULL_ACCELERATION * seconds);
    const distance = Math.hypot(dx, dy);
    const step = Math.min(distance, this.speed[i] * seconds);
    const sprite = this.sprites[i];
    if (distance > 0)
      sprite.setPosition(sprite.x + (dx / distance) * step, sprite.y + (dy / distance) * step);
    return distance - step;
  }

  /**
   * Draws the token nearest to x, y within `reach` there for `ms`, one at a time; its XP once it arrives, else 0. A
   * token already flying to Hakui stays Hakui's.
   */
  feed(ms: number, x: number, y: number, reach: number) {
    if (this.prey < 0 || !this.alive[this.prey] || this.pulled[this.prey]) {
      this.prey = this.idle(x, y, reach);
      if (this.prey < 0) return 0;
      this.speed[this.prey] = PULL_START;
    }
    const i = this.prey;
    if (this.fly(i, x - this.sprites[i].x, y - this.sprites[i].y, ms / 1000) > COLLECT_RADIUS) return 0;
    this.prey = -1;
    return this.collect(i);
  }

  /** The nearest token within `reach` of x, y that is not flying to Hakui, or -1. */
  private idle(x: number, y: number, reach: number) {
    let nearest = -1;
    let best = reach * reach;
    for (let i = 0; i < TOKEN_CAPACITY; i++) {
      const d2 = (this.sprites[i].x - x) ** 2 + (this.sprites[i].y - y) ** 2;
      if (!this.alive[i] || this.pulled[i] || d2 >= best) continue;
      nearest = i;
      best = d2;
    }
    return nearest;
  }

  /**
   * A GC pause: every token not flying to Hakui takes in the others within GARBAGE_RADIUS of it, so the field holds
   * fewer, bigger tokens worth the same XP. An OutOfMemoryError lets go of its token and picks the nearest one again.
   */
  collectGarbage() {
    const reach = GARBAGE_RADIUS * GARBAGE_RADIUS;
    this.prey = -1;
    for (let i = 0; i < TOKEN_CAPACITY; i++) {
      if (!this.lying(i)) continue;
      for (let j = i + 1; j < TOKEN_CAPACITY; j++)
        if (this.lying(j) && distance2(this.sprites[i], this.sprites[j]) <= reach)
          this.grow(i, this.collect(j));
    }
  }

  private lying(i: number) {
    return this.alive[i] && !this.pulled[i];
  }

  /** GIT PULL: every token on the field starts flying to Hakui, however far away. */
  pullAll() {
    for (let i = 0; i < TOKEN_CAPACITY; i++)
      if (this.alive[i] && !this.pulled[i]) {
        this.pulled[i] = 1;
        this.speed[i] = PULL_START;
      }
  }

  private collect(i: number) {
    this.alive[i] = 0;
    this.pulled[i] = 0;
    this.sprites[i].setActive(false).setVisible(false);
    return this.value[i];
  }
}
