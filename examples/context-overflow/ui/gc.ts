import type Phaser from "phaser";
import { COLOR, TEXT, WIDTH } from "../design/tokens";
import { HYPER } from "../domain/enemies";
import type { GcPause } from "../domain/gc";
import type { UiLayer } from "./layer";

const BLINK_MS = 150;
// HYPER blinks this many seconds as it starts.
const HYPER_S = 3;

/** A word blinking near the top of the screen: STOP-THE-WORLD or FULL GC while a GC pause lasts, HYPER as it starts. */
export class GcBanner {
  private readonly text: Phaser.GameObjects.Text;

  constructor(scene: Phaser.Scene, layer: UiLayer) {
    this.text = layer.ui(
      scene.add
        .text(WIDTH / 2, 150, "", { ...TEXT, color: COLOR.spark })
        .setOrigin(0.5, 0)
        .setScale(3)
        .setDepth(80)
        .setVisible(false),
    );
  }

  /** Shows the word for `pause` and run time `ms`, blinking; `running` false hides it. */
  update(running: boolean, pause: GcPause | undefined, ms: number) {
    let word = "";
    if (running && pause) word = pause.full ? "FULL GC" : "STOP-THE-WORLD";
    else if (running && ms >= HYPER * 1000 && ms < (HYPER + HYPER_S) * 1000) word = "HYPER";
    if (word && word !== this.text.text) this.text.setText(word);
    this.text.setVisible(word !== "" && Math.floor(ms / BLINK_MS) % 2 === 0);
  }
}
