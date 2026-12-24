import type Phaser from "phaser";
import { VIGNETTE } from "../design/art";
import { WIDTH } from "../design/tokens";
import { flashStrength, shake } from "../systems/settings";
import type { UiLayer } from "./layer";

const PEAK = 0.5;
const FADE_MS = 350;
// A short, small shake of the world camera only: the HUD's camera stays still, so the numbers stay readable.
const SHAKE_MS = 120;
const SHAKE = 0.004;

/** What a hit on Hakui looks like on screen: the edges pulse red and the world shakes a little. */
export class HurtFlash {
  private readonly camera: Phaser.Cameras.Scene2D.Camera;
  private readonly vignette: Phaser.GameObjects.Image;
  private left = 0;

  constructor(scene: Phaser.Scene, layer: UiLayer) {
    this.camera = scene.cameras.main;
    this.vignette = layer.ui(
      scene.add
        .image(0, 0, "vignette")
        .setOrigin(0)
        .setScale(WIDTH / VIGNETTE.width)
        .setDepth(90)
        .setVisible(false),
    );
  }

  show() {
    this.left = FADE_MS;
    shake(this.camera, SHAKE_MS, SHAKE);
  }

  /** Fades the red edges out over FADE_MS, easing out. */
  update(ms: number) {
    if (this.left <= 0) return;
    this.left = Math.max(0, this.left - ms);
    const t = this.left / FADE_MS;
    this.vignette.setVisible(t > 0).setAlpha(PEAK * t * t * flashStrength());
  }
}
