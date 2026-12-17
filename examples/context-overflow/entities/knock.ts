import type { Point } from "../domain/cluster";

// A push's speed falls off by e every this many ms: a push of v px/s carries an enemy walking at w px/s about
// (v - w) * 0.15 px, since the enemy walks again once the push is slower than its walk.
export const KNOCK_DECAY_MS = 150;

/** The push under way on each slot of a pool. */
export class Knock {
  private readonly x: Float32Array;
  private readonly y: Float32Array;

  constructor(capacity: number) {
    this.x = new Float32Array(capacity);
    this.y = new Float32Array(capacity);
  }

  reset(i: number) {
    this.x[i] = this.y[i] = 0;
  }

  /** Pushes slot `i` along dx, dy at `speed` px/s, unless a faster push is already under way. */
  push(i: number, dx: number, dy: number, speed: number) {
    if (speed * speed <= this.x[i] ** 2 + this.y[i] ** 2) return;
    const length = Math.hypot(dx, dy) || 1;
    this.x[i] = (dx / length) * speed;
    this.y[i] = (dy / length) * speed;
  }

  /** Carries `p` along slot `i`'s push for `ms`, which slows the push down; its speed left, px/s. */
  drift(i: number, p: Point, ms: number) {
    if (!this.x[i] && !this.y[i]) return 0;
    p.x += (this.x[i] * ms) / 1000;
    p.y += (this.y[i] * ms) / 1000;
    const decay = Math.exp(-ms / KNOCK_DECAY_MS);
    this.x[i] *= decay;
    this.y[i] *= decay;
    const left = Math.hypot(this.x[i], this.y[i]);
    if (left < 1) this.reset(i);
    return left;
  }
}
