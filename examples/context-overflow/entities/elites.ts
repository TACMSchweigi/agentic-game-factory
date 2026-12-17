import type Phaser from "phaser";
import { TINT } from "../design/tokens";
import { ENEMIES } from "../domain/enemies";
import type { Enemies } from "./enemies";

// A StackOverflowError splits into at most 8.
const CAPACITY = 8;
const BAR = { w: 32, h: 3, gap: 5 };

/** What elites show and do beyond walking: an HP bar above each. */
export class Elites {
  readonly bars: { track: Phaser.GameObjects.Image; fill: Phaser.GameObjects.Image }[] = [];
  private shown = 0;
  private readonly enemies: Enemies;

  constructor(scene: Phaser.Scene, enemies: Enemies) {
    this.enemies = enemies;
    const bar = (tint: number) =>
      scene.add
        .image(0, 0, "pixel")
        .setOrigin(0, 0.5)
        .setDisplaySize(BAR.w, BAR.h)
        .setTint(tint)
        .setDepth(9)
        .setVisible(false);
    for (let b = 0; b < CAPACITY; b++) this.bars.push({ track: bar(TINT.outline), fill: bar(TINT.spark) });
  }

  /** Call after the enemies moved. */
  update() {
    const { enemies } = this;
    let shown = 0;
    if (enemies.elites)
      for (let k = 0; k < enemies.count && shown < CAPACITY; k++) {
        const i = enemies.slot[k];
        if (enemies.alive[i] && ENEMIES[enemies.kinds[i]].elite) this.showBar(shown++, i);
      }
    for (let b = shown; b < this.shown; b++) {
      this.bars[b].track.setVisible(false);
      this.bars[b].fill.setVisible(false);
    }
    this.shown = shown;
  }

  private showBar(b: number, i: number) {
    const { track, fill } = this.bars[b];
    const sprite = this.enemies.sprites[i];
    const x = Math.round(sprite.x - BAR.w / 2);
    const y = Math.round(sprite.y - sprite.displayHeight / 2 - BAR.gap);
    const left = this.enemies.hp[i] / ENEMIES[this.enemies.kinds[i]].hp;
    track.setPosition(x, y).setVisible(true);
    fill
      .setPosition(x, y)
      .setDisplaySize(Math.ceil(BAR.w * left), BAR.h)
      .setVisible(true);
  }
}
