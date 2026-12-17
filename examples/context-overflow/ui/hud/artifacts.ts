import type Phaser from "phaser";
import { HEIGHT, TINT, WIDTH } from "../../design/tokens";
import type { ArtifactId } from "../../domain/artifacts";
import type { Run } from "../../domain/run";
import type { UiLayer } from "../layer";
import { label, rect } from "./parts";

const DEPTH = 100;
const SIZE = 38;
const GAP = 6;
const TOP = HEIGHT - GAP - SIZE;
// The mild site gives one, the wild one a second.
const SLOTS = 2;

type Slot = {
  left: number;
  plate: Phaser.GameObjects.Image;
  icon: Phaser.GameObjects.Image;
  wild: Phaser.GameObjects.Text;
};

/** The run's artifacts as icons in the bottom-right corner, the first in the corner itself, "WILD" over a wild one. */
export class ArtifactSlots {
  private readonly slots: Slot[] = [];
  private readonly shown: ArtifactId[] = [];
  private wild: ArtifactId | undefined;

  constructor(scene: Phaser.Scene, layer: UiLayer) {
    for (let i = 0; i < SLOTS; i++) this.slots.push(slot(scene, layer, WIDTH - (i + 1) * (GAP + SIZE)));
  }

  update(run: Run) {
    const { owned, wild } = run.artifacts;
    if (owned.length === this.shown.length && wild === this.wild) return;
    this.wild = wild;
    for (let i = 0; i < owned.length; i++) {
      const { plate, icon, wild: word } = this.slots[i];
      this.shown[i] = owned[i];
      plate.setVisible(true);
      icon.setTexture(`icon-${owned[i]}`).setVisible(true);
      word.setVisible(owned[i] === wild);
    }
  }

  /** The artifact whose slot covers x, y on the UI grid, or undefined. */
  at(x: number, y: number) {
    if (y < TOP || y > TOP + SIZE) return undefined;
    for (let i = 0; i < this.shown.length; i++)
      if (x >= this.slots[i].left && x <= this.slots[i].left + SIZE) return this.shown[i];
    return undefined;
  }
}

function slot(scene: Phaser.Scene, layer: UiLayer, left: number): Slot {
  const plate = { x: left, y: TOP, w: SIZE, h: SIZE, tint: TINT.outline, depth: DEPTH, alpha: 0.8 };
  return {
    left,
    plate: rect(scene, layer, plate).setVisible(false),
    icon: layer.ui(
      scene.add
        .image(left + SIZE / 2, TOP + SIZE / 2, "icon-react")
        .setScale(2)
        .setDepth(DEPTH + 1)
        .setVisible(false),
    ),
    wild: label(scene, layer, left + 3, TOP - 11, DEPTH + 1)
      .setText("WILD")
      .setTint(TINT.spark)
      .setVisible(false),
  };
}
