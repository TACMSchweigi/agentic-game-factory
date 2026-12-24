import type Phaser from "phaser";
import { Dive } from "../domain/dive";
import type { EnemyStats } from "../domain/enemies";

// A kind's pictures come in pairs: moving; warning, or a spent dodge; acting; and for a dodging kind its flicker.
const WARN = 2;
const ACT = 4;
const FLICKER = 6;
// A ClassCastException shows one of its halves whole for `ms` of every `every` ms, by turns.
const FLICKERS = { every: 1000, ms: 80 };

/** What each slot of the enemy pool shows, and the dives of those that dive. */
export class Acts {
  /** Ms the slot still shows its act. */
  private readonly left: Float32Array;
  private readonly dives: Dive[];
  // Ms the enemies have been awake: their animation stops while a GC pause passes them 0 ms.
  private clock = 0;

  constructor(capacity: number) {
    this.left = new Float32Array(capacity);
    this.dives = Array.from({ length: capacity }, () => new Dive());
  }

  reset(i: number) {
    this.left[i] = 0;
    this.dives[i].reset();
  }

  /** Slot `i` shows its act from now on, for its kind's `act` ms. */
  start(i: number, { act = 0 }: EnemyStats) {
    this.left[i] = act;
  }

  tick(ms: number) {
    this.clock += ms;
    for (let i = 0; i < this.left.length; i++)
      if (this.left[i]) this.left[i] = Math.max(0, this.left[i] - ms);
  }

  /** Advances slot `i`'s dive by `ms` with Hakui toX, toY away; true while it hovers or dives instead of flying. */
  dive(i: number, sprite: Phaser.GameObjects.Sprite, ms: number, toX: number, toY: number) {
    const dive = this.dives[i];
    const px = dive.tick(ms, toX, toY);
    sprite.x += Math.cos(dive.angle) * px;
    sprite.y += Math.sin(dive.angle) * px;
    sprite.setRotation(dive.phase === "dive" ? dive.angle : 0);
    return dive.phase !== "fly";
  }

  /** The picture slot `i` shows; `second` while it warns, or once its dodge is spent. */
  frame(i: number, stats: EnemyStats, second: boolean) {
    // An uneven offset per slot, so a swarm never steps as one.
    const step = Math.floor(this.clock / stats.stride + i * 0.37) % 2;
    const { phase } = this.dives[i];
    if (phase !== "fly") return (phase === "fold" ? WARN : ACT) + step;
    if (this.left[i]) return ACT + (this.left[i] > stats.act! / 2 ? 0 : 1);
    if (second) return WARN + step;
    const flicker = this.clock + i * 370;
    if (stats.dodges && flicker % FLICKERS.every < FLICKERS.ms)
      return FLICKER + (Math.floor(flicker / FLICKERS.every) % 2);
    return step;
  }
}
