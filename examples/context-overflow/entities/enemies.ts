import type Phaser from "phaser";
import type { Point } from "../domain/cluster";
import { ENEMIES, type EnemyKind } from "../domain/enemies";

export const ENEMY_CAPACITY = 400;
/** Contact and hit radius of an enemy, art px. */
export const ENEMY_RADIUS = 6;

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
      const step = (ENEMIES[this.kinds[i]].speed * this.pace[i] * ms) / 1000 / (Math.hypot(dx, dy) || 1);
      sprite.x += dx * step;
      sprite.y += dy * step;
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
