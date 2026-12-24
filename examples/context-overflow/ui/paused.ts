import type Phaser from "phaser";
import { TEXT, WIDTH } from "../design/tokens";
import type { UiLayer } from "./layer";

/** The pause screen's text, hidden until the run pauses. */
export function pausedText(scene: Phaser.Scene, layer: UiLayer) {
  return layer.ui(
    scene.add
      // High up: the tooltips open above the bottom row and reach to the middle of the screen.
      .text(WIDTH / 2, 130, "PAUSED\n\nHOVER AN ICON\nFOR DETAILS\n\nP: GO ON  T: END RUN", {
        ...TEXT,
        align: "center",
      })
      .setOrigin(0.5)
      .setScale(2)
      .setDepth(100)
      .setVisible(false),
  );
}
