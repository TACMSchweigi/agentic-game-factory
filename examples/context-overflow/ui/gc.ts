import type Phaser from "phaser";
import { COLOR, TEXT, WIDTH } from "../design/tokens";
import type { UiLayer } from "./layer";

// The banner blinks on and off every BLINK_MS.
const BLINK_MS = 150;

/** "STOP-THE-WORLD", blinking near the top of the screen while a GC pause lasts. */
export class GcBanner {
  private readonly text: Phaser.GameObjects.Text;

  constructor(scene: Phaser.Scene, layer: UiLayer) {
    this.text = layer.ui(
      scene.add
        .text(WIDTH / 2, 150, "STOP-THE-WORLD", { ...TEXT, color: COLOR.spark })
        .setOrigin(0.5, 0)
        .setScale(3)
        .setDepth(80)
        .setVisible(false),
    );
  }

  /** Shows the banner while `paused`, blinking on the run clock `ms`. */
  update(paused: boolean, ms: number) {
    this.text.setVisible(paused && Math.floor(ms / BLINK_MS) % 2 === 0);
  }
}
