import type Phaser from "phaser";
import type { Point } from "../domain/cluster";
import { ENEMIES, type EnemyKind } from "../domain/enemies";

export const ENEMY_CAPACITY = 400;
/** Contact and hit radius of an enemy, art px. */
export const ENEMY_RADIUS = 6;
// A push's speed falls off by e every this many ms: a push of v px/s carries an enemy walking at w px/s about
// (v - w) * 0.15 px, since the enemy walks again once the push is slower than its walk.
const KNOCK_DECAY_MS = 150;

/**
 * Every enemy on the field: a pool of ENEMY_CAPACITY sprites made once, walked by index. A slot is live while
 * `alive[i]`. Each frame, `points[0..count)` holds the live positions and `slot[k]` the pool index of `points[k]`.
 */
export class Enemies {
  readonly sprites: Phaser.GameObjects.Sprite[] = [];
  readonly alive = new Uint8Array(ENEMY_CAPACITY);
  readonly hp = new Float32Array(ENEMY_CAPACITY);
  readonly kinds: EnemyKind[] = [];
  readonly points: Point[] = [];
  readonly slot = new Int16Array(ENEMY_CAPACITY);
  count = 0;
  private readonly pace = new Float32Array(ENEMY_CAPACITY);
  private readonly knockX = new Float32Array(ENEMY_CAPACITY);
  private readonly knockY = new Float32Array(ENEMY_CAPACITY);
  private next = 0;
  private readonly onKill: (x: number, y: number, tokens: number) => void;
  private readonly onHit: (x: number, y: number, amount: number) => void;

  constructor(
    scene: Phaser.Scene,
    onKill: (x: number, y: number, tokens: number) => void,
    onHit: (x: number, y: number, amount: number) => void,
  ) {
    this.onKill = onKill;
    this.onHit = onHit;
    for (let i = 0; i < ENEMY_CAPACITY; i++) {
      this.sprites.push(scene.add.sprite(0, 0, "npe", 0).setDepth(5).setActive(false).setVisible(false));
      this.kinds.push("npe");
      this.points.push({ x: 0, y: 0 });
      // Each enemy runs a little faster or slower, so a swarm arrives strung out; once at Hakui they still stack.
      this.pace[i] = 0.85 + ((i * 37) % 31) / 100;
    }
  }

  /** Puts an enemy of `kind` at x, y; its pool index, or -1 when the pool is full. */
  spawn(kind: EnemyKind, x: number, y: number) {
    for (let n = 0; n < ENEMY_CAPACITY; n++) {
      const i = (this.next + n) % ENEMY_CAPACITY;
      if (this.alive[i]) continue;
      this.next = (i + 1) % ENEMY_CAPACITY;
      this.alive[i] = 1;
      this.kinds[i] = kind;
      this.hp[i] = ENEMIES[kind].hp;
      this.knockX[i] = this.knockY[i] = 0;
      this.sprites[i].setPosition(x, y).setActive(true).setVisible(true);
      return i;
    }
    return -1;
  }

  /** Moves every live enemy toward tx, ty for `ms`, and refreshes `points`. */
  update(ms: number, tx: number, ty: number, now: number) {
    this.count = 0;
    for (let i = 0; i < ENEMY_CAPACITY; i++) {
      if (!this.alive[i]) continue;
      const sprite = this.sprites[i];
      const dx = tx - sprite.x;
      const dy = ty - sprite.y;
      const speed = ENEMIES[this.kinds[i]].speed * this.pace[i];
      // A push faster than the enemy's own walk stops the walk, or the walk would cancel most of the push.
      const pushed = this.knockX[i] || this.knockY[i] ? this.drift(i, ms) : 0;
      if (pushed < speed) {
        const step = (speed * ms) / 1000 / (Math.hypot(dx, dy) || 1);
        sprite.x += dx * step;
        sprite.y += dy * step;
      }
      sprite.setFrame(Math.floor(now / 200 + i) % 2);
      this.points[this.count].x = sprite.x;
      this.points[this.count].y = sprite.y;
      this.slot[this.count++] = i;
    }
  }

  /** The damage of the first live enemy touching a circle at x, y of `radius`, or 0. */
  touching(x: number, y: number, radius: number) {
    const reach = (radius + ENEMY_RADIUS) ** 2;
    for (let i = 0; i < ENEMY_CAPACITY; i++)
      if (this.alive[i] && (this.sprites[i].x - x) ** 2 + (this.sprites[i].y - y) ** 2 <= reach)
        return ENEMIES[this.kinds[i]].damage;
    return 0;
  }

  /**
   * Pool index of the live enemy nearest to x, y within `range`, or -1. With `halfWidth` and `halfHeight` it also stays
   * inside that box around x, y: Grep shoots only what the player can see.
   */
  nearest(x: number, y: number, range: number, halfWidth = Infinity, halfHeight = Infinity) {
    let best = -1;
    let bestD2 = range * range;
    for (let i = 0; i < ENEMY_CAPACITY; i++) {
      if (!this.alive[i]) continue;
      const dx = this.sprites[i].x - x;
      const dy = this.sprites[i].y - y;
      const d2 = dx * dx + dy * dy;
      if (d2 > bestD2 || Math.abs(dx) > halfWidth || Math.abs(dy) > halfHeight) continue;
      best = i;
      bestD2 = d2;
    }
    return best;
  }

  /** Deals `amount` to enemy `i` and reports the hit; true when it died, which frees its slot and reports the kill. */
  damage(i: number, amount: number) {
    if (!this.alive[i]) return false;
    const sprite = this.sprites[i];
    this.hp[i] -= amount;
    this.onHit(sprite.x, sprite.y, amount);
    if (this.hp[i] > 0) return false;
    this.alive[i] = 0;
    sprite.setActive(false).setVisible(false);
    this.onKill(sprite.x, sprite.y, ENEMIES[this.kinds[i]].tokens);
    return true;
  }

  /** KILL -9: kills every live enemy within halfWidth, halfHeight of x, y through damage(), so each kill counts. */
  killInView(x: number, y: number, halfWidth: number, halfHeight: number) {
    for (let i = 0; i < ENEMY_CAPACITY; i++)
      if (
        this.alive[i] &&
        Math.abs(this.sprites[i].x - x) <= halfWidth &&
        Math.abs(this.sprites[i].y - y) <= halfHeight
      )
        this.damage(i, this.hp[i]);
  }

  /**
   * Pushes live enemy `i` straight away from x, y at `speed` px/s, unless a faster push is already under way: a weak
   * hit never cancels a strong one.
   */
  knock(i: number, x: number, y: number, speed: number) {
    if (!this.alive[i] || speed * speed <= this.knockX[i] ** 2 + this.knockY[i] ** 2) return;
    const dx = this.sprites[i].x - x;
    const dy = this.sprites[i].y - y;
    const length = Math.hypot(dx, dy) || 1;
    this.knockX[i] = (dx / length) * speed;
    this.knockY[i] = (dy / length) * speed;
  }

  /** Pushes every live enemy within `radius` of cx, cy away from `from` at `speed` px/s. */
  shove(cx: number, cy: number, radius: number, from: Point, speed: number) {
    const r2 = radius * radius;
    for (let i = 0; i < ENEMY_CAPACITY; i++)
      if (this.alive[i] && (this.sprites[i].x - cx) ** 2 + (this.sprites[i].y - cy) ** 2 <= r2)
        this.knock(i, from.x, from.y, speed);
  }

  /** Carries enemy `i` along its push for `ms`, which slows the push down; its speed left, px/s. */
  private drift(i: number, ms: number) {
    const sprite = this.sprites[i];
    sprite.x += (this.knockX[i] * ms) / 1000;
    sprite.y += (this.knockY[i] * ms) / 1000;
    const decay = Math.exp(-ms / KNOCK_DECAY_MS);
    this.knockX[i] *= decay;
    this.knockY[i] *= decay;
    const left = Math.hypot(this.knockX[i], this.knockY[i]);
    if (left < 1) this.knockX[i] = this.knockY[i] = 0;
    return left;
  }

  /** Removes every enemy farther than `range` from x, y, so a pool slot left behind comes back. */
  cull(x: number, y: number, range: number) {
    const r2 = range * range;
    for (let i = 0; i < ENEMY_CAPACITY; i++)
      if (this.alive[i] && (this.sprites[i].x - x) ** 2 + (this.sprites[i].y - y) ** 2 > r2) {
        this.alive[i] = 0;
        this.sprites[i].setActive(false).setVisible(false);
      }
  }
}
