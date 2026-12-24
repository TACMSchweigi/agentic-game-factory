import type Phaser from "phaser";
import { COLOR, HEIGHT, TEXT, TINT, WIDTH } from "../design/tokens";
import type { Run } from "../domain/run";
import { clock, rect } from "./hud/parts";
import type { UiLayer } from "./layer";

const DEPTH = 140;

/**
 * "Session crashed", or "System.exit(0)" when the 30-minute limit ended the run, or "Session closed" when the player did: over a dim backdrop, the time
 * survived, kills, level reached, the merged PRs earned and their total, and how to start anew.
 */
export class CrashPanel {
  private readonly parts: (Phaser.GameObjects.Image | Phaser.GameObjects.Text)[] = [];
  private readonly title: Phaser.GameObjects.Text;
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
    this.title = text(150, " ", 3, COLOR.error);
    this.stats = text(220, " ", 2);
    this.parts.push(
      rect(scene, layer, { x: 0, y: 0, w: WIDTH, h: HEIGHT, tint: TINT.outline, depth: DEPTH, alpha: 0.8 }),
      this.title,
      this.stats,
      text(420, "ENTER: RULES  R: NEW SESSION  T: TITLE", 2, COLOR.hakui),
    );
    for (const part of this.parts) part.setVisible(false);
  }

  show(run: Run, earned: number, total: number) {
    this.title.setText(run.exited ? "SYSTEM.EXIT(0)" : run.crashed ? "SESSION CRASHED" : "SESSION CLOSED");
    this.stats.setText(
      `TIME ${clock(run.seconds)}\nKILLS ${run.kills}\nLEVEL ${run.level}\n\nMERGED PRS +${earned}\nTOTAL ${total}`,
    );
    for (const part of this.parts) part.setVisible(true);
  }
}
