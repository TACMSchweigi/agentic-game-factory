import type Phaser from "phaser";
import { TINT } from "../design/tokens";
import type { Blocks } from "../domain/blocks";
import { ENEMIES } from "../domain/enemies";
import { Leak } from "./elites/leak";
import { Recursion } from "./elites/recursion";
import type { Enemies } from "./enemies";
import type { Tokens } from "./tokens";

// As many as one StackOverflowError splits into.
const BARS = 8;
const BAR = { w: 32, h: 3, gap: 5 };

/** What elites show and do beyond walking: an HP bar above each, and each kind's own attack. */
export class Elites {
  readonly bars: { track: Phaser.GameObjects.Image; fill: Phaser.GameObjects.Image }[] = [];
  readonly recursion: Recursion;
  readonly leak: Leak;
  private shown = 0;
  private readonly enemies: Enemies;

  constructor(scene: Phaser.Scene, enemies: Enemies, blocks: Blocks, tokens: Tokens) {
    this.enemies = enemies;
    this.recursion = new Recursion(scene, enemies, blocks);
    this.leak = new Leak(scene, enemies, tokens);
    const bar = (tint: number) =>
      scene.add
        .image(0, 0, "pixel")
        .setOrigin(0, 0.5)
        .setDisplaySize(BAR.w, BAR.h)
        .setTint(tint)
        .setDepth(9)
        .setVisible(false);
    for (let b = 0; b < BARS; b++) this.bars.push({ track: bar(TINT.outline), fill: bar(TINT.spark) });
  }

  /**
   * Advances every elite by `ms` with Hakui at x, y, after the enemies walked; the damage of a heap dump that reaches
   * Hakui, or 0.
   */
  update(ms: number, x: number, y: number) {
    const { enemies, recursion, leak } = this;
    recursion.clear();
    leak.clear(ms);
    let shown = 0;
    let damage = 0;
    for (let k = 0; enemies.elites && k < enemies.count; k++) {
      const i = enemies.slot[k];
      const { elite, charges, leaks } = ENEMIES[enemies.kinds[i]];
      if (!elite || !enemies.alive[i]) continue;
      if (charges) recursion.act(i, ms, x, y);
      if (leaks) damage = Math.max(damage, leak.act(i, ms, x, y));
      enemies.fresh[i] = 0;
      if (shown < BARS) this.showBar(shown++, i);
    }
    recursion.spread(ms, x, y);
    for (let b = shown; b < this.shown; b++) {
      this.bars[b].track.setVisible(false);
      this.bars[b].fill.setVisible(false);
    }
    this.shown = shown;
    return damage;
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
