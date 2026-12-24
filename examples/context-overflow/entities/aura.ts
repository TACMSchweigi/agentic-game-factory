import type Phaser from "phaser";
import { GLOW_FRAMES, SHIELD_FRAMES } from "../design/art";
import type { Run } from "../domain/run";
import { sfx } from "../systems/sound";

const BREAK_MS = 240;

/** What shows around Hakui: LONG THINK's glow as it builds up, and TRY/CATCH's shield, which breaks on a caught hit. */
export class Aura {
  private readonly glow: Phaser.GameObjects.Image;
  private readonly shield: Phaser.GameObjects.Image;
  private shielded = false;
  private brokenMs = BREAK_MS;

  constructor(scene: Phaser.Scene) {
    // The glow under the enemies, the shield above them, so neither is lost in a swarm nor hides one.
    this.glow = scene.add.image(0, 0, "glow", 0).setDepth(4.5).setVisible(false);
    this.shield = scene.add.image(0, 0, "shield", 0).setDepth(9.5).setVisible(false);
  }

  update(ms: number, x: number, y: number, run: Run) {
    const step = run.upgrades.think ? Math.floor(run.stance.thought * GLOW_FRAMES) : 0;
    this.glow.setVisible(step > 0).setPosition(x, y);
    if (step) this.glow.setFrame(step - 1);

    if (run.shielded !== this.shielded) {
      this.shielded = run.shielded;
      this.brokenMs = 0;
      if (this.shielded) sfx.shieldBack();
      else sfx.caught();
    }
    this.brokenMs += ms;
    const breaking = !this.shielded && this.brokenMs < BREAK_MS;
    this.shield.setVisible(this.shielded || breaking).setPosition(x, y);
    this.shield.setFrame(breaking ? 1 + Math.floor((this.brokenMs / BREAK_MS) * (SHIELD_FRAMES - 1)) : 0);
  }
}
