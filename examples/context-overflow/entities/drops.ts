import type Phaser from "phaser";
import { DROP_KINDS, type DropKind, neverDropped, rollDrop } from "../domain/drops";

const CAPACITY = 16;
// Inside the pickup radius a drop flies to Hakui like a token: it starts slow and speeds up, so it also catches a
// Hakui with every speed upgrade.
const PULL_START = 60;
const PULL_ACCELERATION = 600;
const PULL_MAX = 420;
const COLLECT_RADIUS = 8;
// A drop on the floor bobs this many art px up and down every BOB_MS, so it reads as an item and not as floor.
const BOB = 1.5;
const BOB_MS = 900;

/** Items killed enemies leave on the floor: a pool of CAPACITY sprites, one frame of "drops" per kind. */
export class Drops {
  readonly sprites: Phaser.GameObjects.Image[] = [];
  readonly alive = new Uint8Array(CAPACITY);
  readonly kinds: DropKind[] = [];
  private readonly baseY = new Float32Array(CAPACITY);
  private readonly pulled = new Uint8Array(CAPACITY);
  private readonly speed = new Float32Array(CAPACITY);
  private readonly last = neverDropped();

  constructor(scene: Phaser.Scene) {
    for (let i = 0; i < CAPACITY; i++) {
      this.sprites.push(scene.add.image(0, 0, "drops", 0).setDepth(5.5).setVisible(false));
      this.kinds.push("hotfix");
    }
  }

  /** Rolls the drop of one kill at run time `now` and leaves it at x, y. */
  roll(x: number, y: number, now: number) {
    const kind = rollDrop(Math.random, now, this.last);
    if (kind) this.drop(kind, x, y);
  }

  /** Leaves a `kind` drop at x, y; its pool index, or -1 when the pool is full. */
  drop(kind: DropKind, x: number, y: number) {
    for (let i = 0; i < CAPACITY; i++) {
      if (this.alive[i]) continue;
      this.alive[i] = 1;
      this.pulled[i] = 0;
      this.speed[i] = PULL_START;
      this.kinds[i] = kind;
      this.baseY[i] = y;
      this.sprites[i].setFrame(DROP_KINDS.indexOf(kind)).setPosition(x, y).setVisible(true);
      return i;
    }
    return -1;
  }

  /**
   * Bobs the drops and pulls those within `pickup` of x, y toward it; the kind of one drop collected this frame, or
   * undefined. A second drop arriving in the same frame is collected in the next.
   */
  update(ms: number, time: number, x: number, y: number, pickup: number) {
    const bob = Math.sin((time / BOB_MS) * Math.PI * 2) * BOB;
    let collected: DropKind | undefined;
    for (let i = 0; i < CAPACITY; i++) {
      if (!this.alive[i]) continue;
      const sprite = this.sprites[i];
      const dx = x - sprite.x;
      const dy = y - this.baseY[i];
      const distance = Math.hypot(dx, dy);
      if (distance <= pickup) this.pulled[i] = 1;
      if (!this.pulled[i]) {
        sprite.y = this.baseY[i] + bob;
        continue;
      }
      this.speed[i] = Math.min(PULL_MAX, this.speed[i] + (PULL_ACCELERATION * ms) / 1000);
      const step = (this.speed[i] * ms) / 1000;
      const move = Math.min(distance, step) / (distance || 1);
      sprite.x += dx * move;
      this.baseY[i] += dy * move;
      sprite.y = this.baseY[i];
      if (collected || distance - step > COLLECT_RADIUS) continue;
      this.alive[i] = 0;
      sprite.setVisible(false);
      collected = this.kinds[i];
    }
    return collected;
  }

  /**
   * Frees every drop farther than `range` from x, y, so drops left behind never fill the pool; a RELEASE chest stays,
   * as only an elite leaves one.
   */
  cull(x: number, y: number, range: number) {
    const r2 = range * range;
    for (let i = 0; i < CAPACITY; i++)
      if (
        this.alive[i] &&
        this.kinds[i] !== "release" &&
        (this.sprites[i].x - x) ** 2 + (this.baseY[i] - y) ** 2 > r2
      ) {
        this.alive[i] = 0;
        this.sprites[i].setVisible(false);
      }
  }
}
