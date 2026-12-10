import type Phaser from "phaser";

export const TOKEN_CAPACITY = 300;
// A dropped token lands up to this many art px off the kill, so a swarm's drops do not stack into one sprite.
const SCATTER = 6;
// A pulled token starts slow and accelerates, so it falls straight in rather than orbiting a running Hakui
// (110 px/s at the start, about 250 px/s with every speed upgrade).
const PULL_START = 60;
const PULL_ACCELERATION = 600;
const PULL_MAX = 420;
const COLLECT_RADIUS = 8;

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
  private readonly dropped = new Float64Array(TOKEN_CAPACITY);
  private drops = 0;

  constructor(scene: Phaser.Scene) {
    for (let i = 0; i < TOKEN_CAPACITY; i++)
      this.sprites.push(scene.add.sprite(0, 0, "token").setDepth(4).setActive(false).setVisible(false));
  }

  /** Puts one token worth `count` near x, y; with the pool full, the oldest token's value moves into it. */
  drop(x: number, y: number, count: number) {
    let slot = -1;
    let oldest = -1;
    for (let i = 0; i < TOKEN_CAPACITY && slot < 0; i++) {
      if (!this.alive[i]) slot = i;
      else if (oldest < 0 || this.dropped[i] < this.dropped[oldest]) oldest = i;
    }
    if (slot < 0) {
      slot = oldest;
      count += this.value[slot];
    }
    this.alive[slot] = 1;
    this.value[slot] = count;
    this.pulled[slot] = 0;
    this.speed[slot] = 0;
    this.dropped[slot] = this.drops++;
    const dx = (Math.random() - 0.5) * 2 * SCATTER;
    const dy = (Math.random() - 0.5) * 2 * SCATTER;
    this.sprites[slot]
      .setPosition(x + dx, y + dy)
      .setActive(true)
      .setVisible(true);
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
      this.speed[i] = Math.min(PULL_MAX, this.speed[i] + PULL_ACCELERATION * seconds);
      const distance = Math.sqrt(d2);
      const step = Math.min(distance, this.speed[i] * seconds);
      if (distance > 0)
        sprite.setPosition(sprite.x + (dx / distance) * step, sprite.y + (dy / distance) * step);
      if (distance - step <= COLLECT_RADIUS) collected += this.collect(i);
    }
    return collected;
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
