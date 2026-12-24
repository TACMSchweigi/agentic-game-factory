import type Phaser from "phaser";
import type { EnemyKind } from "../domain/enemies";

const CAPACITY = 96;
const DEATH_MS = 200;

/** Exceptions breaking into pixels: a pool of CAPACITY images; a death past that takes over the oldest. */
export class Deaths {
  readonly sprites: Phaser.GameObjects.Image[] = [];
  private readonly left = new Float32Array(CAPACITY);
  private next = 0;

  constructor(scene: Phaser.Scene) {
    // Below the living, so a death never hides an enemy.
    for (let d = 0; d < CAPACITY; d++)
      this.sprites.push(scene.add.image(0, 0, "npe-death", 0).setDepth(4).setVisible(false));
  }

  show(kind: EnemyKind, x: number, y: number) {
    this.left[this.next] = DEATH_MS;
    this.sprites[this.next].setTexture(`${kind}-death`, 0).setPosition(x, y).setVisible(true);
    this.next = (this.next + 1) % CAPACITY;
  }

  /** Runs on Hakui's clock, whose skills kill during a GC pause too. */
  update(ms: number) {
    for (let d = 0; d < CAPACITY; d++) {
      if (!this.left[d]) continue;
      this.left[d] = Math.max(0, this.left[d] - ms);
      if (!this.left[d]) this.sprites[d].setVisible(false);
      else if (this.left[d] <= DEATH_MS / 2) this.sprites[d].setFrame(1);
    }
  }
}
