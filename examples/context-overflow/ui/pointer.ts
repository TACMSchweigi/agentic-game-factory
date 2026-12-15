import type Phaser from "phaser";
import { HEIGHT, TINT, WIDTH } from "../design/tokens";
import { label } from "./hud/parts";
import type { UiLayer } from "./layer";

const DEPTH = 90;
// How far from the screen's centre the arrow sits: inside the HUD's rows at the top and bottom.
const BOX = { x: WIDTH / 2 - 24, y: HEIGHT / 2 - 70 };
const LABEL_GAP = 34;
const BLINK_MS = 400;

/** An arrow at the edge of the screen toward something off-screen, with a word beside it. */
export class Pointer {
  private readonly arrow: Phaser.GameObjects.Image;
  private readonly word: Phaser.GameObjects.Text;

  constructor(scene: Phaser.Scene, layer: UiLayer, word: string) {
    this.arrow = layer.ui(scene.add.image(0, 0, "arrow").setDepth(DEPTH).setTint(TINT.spark).setScale(1.5));
    this.word = label(scene, layer, 0, 0, DEPTH).setText(word).setTint(TINT.spark);
    this.hide();
  }

  /** Points at what lies dx, dy from the screen's centre, blinking on the clock `ms`; hidden once that is on screen. */
  point(dx: number, dy: number, ms: number) {
    if (Math.abs(dx) < WIDTH / 2 && Math.abs(dy) < HEIGHT / 2) return this.hide();
    const scale = Math.min(BOX.x / Math.abs(dx), BOX.y / Math.abs(dy));
    const length = Math.hypot(dx, dy);
    const x = WIDTH / 2 + dx * scale;
    const y = HEIGHT / 2 + dy * scale;
    const alpha = Math.floor(ms / BLINK_MS) % 2 ? 0.6 : 1;
    this.arrow.setPosition(x, y).setRotation(Math.atan2(dy, dx)).setAlpha(alpha).setVisible(true);
    this.word
      .setPosition(
        Math.round(x - (dx / length) * LABEL_GAP - this.word.width / 2),
        Math.round(y - (dy / length) * (LABEL_GAP / 2) - 4),
      )
      .setVisible(true);
  }

  hide() {
    this.arrow.setVisible(false);
    this.word.setVisible(false);
  }
}
