import type Phaser from "phaser";
import { COLOR, HEIGHT, TEXT, TINT, WIDTH } from "../design/tokens";
import type { Run } from "../domain/run";
import { clock, rect } from "./hud/parts";
import type { UiLayer } from "./layer";

const DEPTH = 140;

/** "Session crashed": over a dim backdrop, the time survived, kills and level reached, and how to start anew. */
export class CrashPanel {
  private readonly parts: (Phaser.GameObjects.Image | Phaser.GameObjects.Text)[] = [];
  private readonly stats: Phaser.GameObjects.Text;

  constructor(scene: Phaser.Scene, layer: UiLayer) {
    const text = (y: number, value: string, scale: number, color = COLOR.text) =>
      layer.ui(
        scene.add
          .text(WIDTH / 2, y, value, { ...TEXT, color, align: "center", lineSpacing: 6 })
          .setOrigin(0.5, 0)
          .setScale(scale)
          .setDepth(DEPTH + 10),
      );
    this.parts.push(
      rect(scene, layer, { x: 0, y: 0, w: WIDTH, h: HEIGHT, tint: TINT.outline, depth: DEPTH, alpha: 0.8 }),
      text(170, "SESSION CRASHED", 3, COLOR.error),
    );
    this.stats = text(240, " ", 2);
    this.parts.push(this.stats, text(350, "R: NEW SESSION", 2, COLOR.hakui));
    for (const part of this.parts) part.setVisible(false);
  }

  show(run: Run) {
    this.stats.setText(`TIME ${clock(run.seconds)}\nKILLS ${run.kills}\nLEVEL ${run.level}`);
    for (const part of this.parts) part.setVisible(true);
  }
}
