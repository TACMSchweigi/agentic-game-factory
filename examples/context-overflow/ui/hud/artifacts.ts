import type Phaser from "phaser";
import { HEIGHT, TINT, WIDTH } from "../../design/tokens";
import type { ArtifactId } from "../../domain/artifacts";
import type { Run } from "../../domain/run";
import type { UiLayer } from "../layer";
import { rect } from "./parts";

const DEPTH = 100;
const SIZE = 38;
const LEFT = WIDTH - 6 - SIZE;
const TOP = HEIGHT - 6 - SIZE;

/** The run's artifact as an icon in the bottom-right corner, empty until one is taken. */
export class ArtifactSlot {
  private readonly plate: Phaser.GameObjects.Image;
  private readonly icon: Phaser.GameObjects.Image;
  private shown: ArtifactId | undefined;

  constructor(scene: Phaser.Scene, layer: UiLayer) {
    this.plate = rect(scene, layer, {
      x: LEFT,
      y: TOP,
      w: SIZE,
      h: SIZE,
      tint: TINT.outline,
      depth: DEPTH,
      alpha: 0.8,
    }).setVisible(false);
    this.icon = layer.ui(
      scene.add
        .image(LEFT + SIZE / 2, TOP + SIZE / 2, "icon-react")
        .setScale(2)
        .setDepth(DEPTH + 1)
        .setVisible(false),
    );
  }

  update(run: Run) {
    const id = run.artifacts.owned[0];
    if (id === this.shown) return;
    this.shown = id;
    this.icon.setTexture(`icon-${id}`).setVisible(true);
    this.plate.setVisible(true);
  }

  /** The artifact when its slot covers x, y on the UI grid, or undefined. */
  at(x: number, y: number) {
    return x >= LEFT && x <= LEFT + SIZE && y >= TOP && y <= TOP + SIZE ? this.shown : undefined;
  }
}
