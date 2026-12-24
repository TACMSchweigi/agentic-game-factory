import type { UpgradeId } from "./skills";
import { hotPathAt, THINK_MS, thinkAt } from "./upgrades";

/** Whether Hakui stands or moves, and the damage that adds: LONG THINK's while it stands, HOT PATH's while it moves. */
export class Stance {
  private moving = false;
  private stillMs = 0;

  update(moving: boolean, ms: number) {
    this.moving = moving;
    this.stillMs = moving ? 0 : this.stillMs + ms;
  }

  /** How far LONG THINK has built up, 0 to 1. */
  get thought() {
    return Math.min(1, this.stillMs / THINK_MS);
  }

  /** What every hit's damage is multiplied by now, at move speed `speed`. */
  factor(upgrades: Readonly<Record<UpgradeId, number>>, speed: number) {
    return 1 + (this.moving ? hotPathAt(upgrades.hotpath, speed) : thinkAt(upgrades.think) * this.thought);
  }
}
