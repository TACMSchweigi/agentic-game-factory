import type Phaser from "phaser";
import { HEIGHT, TINT } from "../../design/tokens";
import type { Run } from "../../domain/run";
import { UPGRADE_IDS, type UpgradeId } from "../../domain/skills";
import type { UiLayer } from "../layer";
import { label, rect } from "./parts";

const DEPTH = 100;
// A slot fits the 16x16 icon at 2x and a count up to "x99".
const SLOT_W = 64;
const SLOT_H = 38;
const GAP = 4;
const LEFT = 6;
const TOP = HEIGHT - 6 - SLOT_H;

type Slot = {
  plate: Phaser.GameObjects.Image;
  icon: Phaser.GameObjects.Image;
  count: Phaser.GameObjects.Text;
};

/** The owned upgrades in the bottom-left corner, each an icon and how often it was picked. */
export class UpgradeBar {
  private readonly slots: Slot[] = [];
  private readonly shown = UPGRADE_IDS.map(() => -1);

  constructor(scene: Phaser.Scene, layer: UiLayer) {
    for (const id of UPGRADE_IDS)
      this.slots.push({
        plate: rect(scene, layer, {
          x: 0,
          y: TOP,
          w: SLOT_W,
          h: SLOT_H,
          tint: TINT.outline,
          depth: DEPTH,
          alpha: 0.8,
        }),
        icon: layer.ui(
          scene.add
            .image(0, TOP + SLOT_H / 2, `icon-${id}`)
            .setScale(2)
            .setDepth(DEPTH + 1),
        ),
        count: label(scene, layer, 0, TOP + SLOT_H / 2 - 4, DEPTH + 1),
      });
    this.layout();
  }

  update(run: Run) {
    let changed = false;
    for (let i = 0; i < UPGRADE_IDS.length; i++) {
      const n = run.upgrades[UPGRADE_IDS[i]];
      if (n === this.shown[i]) continue;
      this.shown[i] = n;
      this.slots[i].count.setText(`x${n}`);
      changed = true;
    }
    if (changed) this.layout();
  }

  /** The owned upgrade whose slot covers x, y on the UI grid, or undefined. */
  at(x: number, y: number): UpgradeId | undefined {
    if (y < TOP || y > TOP + SLOT_H) return undefined;
    for (let i = 0; i < UPGRADE_IDS.length; i++) {
      const { plate } = this.slots[i];
      if (plate.visible && x >= plate.x && x <= plate.x + SLOT_W) return UPGRADE_IDS[i];
    }
    return undefined;
  }

  /** Places the owned slots side by side from the left edge, in the order of UPGRADE_IDS, and hides the others. */
  private layout() {
    let x = LEFT;
    for (let i = 0; i < UPGRADE_IDS.length; i++) {
      const { plate, icon, count } = this.slots[i];
      const owned = this.shown[i] > 0;
      plate.setVisible(owned).setX(x);
      icon.setVisible(owned).setX(x + 20);
      count.setVisible(owned).setX(x + 38);
      if (owned) x += SLOT_W + GAP;
    }
  }
}
