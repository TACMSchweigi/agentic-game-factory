import type Phaser from "phaser";
import { SWEEP_FRAMES } from "../../design/art";
import { HEIGHT, TINT, WIDTH } from "../../design/tokens";
import type { Run } from "../../domain/run";
import { MAX_RANK, SKILL_IDS, type SkillId } from "../../domain/skills";
import type { UiLayer } from "../layer";
import { rect } from "./parts";

const DEPTH = 100;
// One slot: a 16x16 icon at 2x on a plate, a row of rank pips under it.
const SLOT_W = 40;
const SLOT_H = 46;
const GAP = 6;
const TOP = HEIGHT - 6 - SLOT_H;
const ICON_Y = TOP + 20;
const PIP = { w: 5, h: 2, gap: 2, y: TOP + 40 };
// "429" blinks this many ms on, then off. A skill whose rate limit is shorter than FLASH_MIN_MS (Subagent's drones
// tick every 400 ms) never shows it: the label would blink on almost every frame and read as noise.
const FLASH_MS = 150;
const FLASH_MIN_MS = 600;

type Slot = {
  plate: Phaser.GameObjects.Image;
  icon: Phaser.GameObjects.Image;
  sweep: Phaser.GameObjects.Image;
  flash: Phaser.GameObjects.Image;
  pips: Phaser.GameObjects.Image[];
  rank: number;
  frame: number;
};

/** The skill bar at the bottom centre: one slot per owned skill, its rank, cooldown sweep and "429" flash. */
export class SkillBar {
  private readonly slots: Slot[] = [];
  private owned = -1;

  constructor(scene: Phaser.Scene, layer: UiLayer) {
    for (const id of SKILL_IDS) this.slots.push(slot(scene, layer, id));
  }

  update(run: Run, cooldownLeft: Record<SkillId, number>, now: number) {
    let owned = 0;
    for (let i = 0; i < SKILL_IDS.length; i++) if (run.ranks[SKILL_IDS[i]] > 0) owned |= 1 << i;
    if (owned !== this.owned) this.layout((this.owned = owned));
    const blink = Math.floor(now / FLASH_MS) % 2 === 0;
    for (let i = 0; i < SKILL_IDS.length; i++) {
      if (!(owned & (1 << i))) continue;
      const id = SKILL_IDS[i];
      const s = this.slots[i];
      const left = cooldownLeft[id];
      const frame = left > 0 ? Math.round(left * (SWEEP_FRAMES - 1)) : 0;
      if (frame !== s.frame) s.sweep.setFrame((s.frame = frame)).setVisible(frame > 0);
      const flashing = blink && left > 0 && run.cooldown(id) >= FLASH_MIN_MS;
      if (flashing !== s.flash.visible) s.flash.setVisible(flashing);
      if (run.ranks[id] !== s.rank) showRank(s, (s.rank = run.ranks[id]));
    }
  }

  /** Places the owned slots side by side, centred, in the order of SKILL_IDS, and hides the others. */
  private layout(owned: number) {
    let count = 0;
    for (let i = 0; i < SKILL_IDS.length; i++) if (owned & (1 << i)) count++;
    let x = WIDTH / 2 - (count * SLOT_W + (count - 1) * GAP) / 2;
    for (let i = 0; i < SKILL_IDS.length; i++) {
      const s = this.slots[i];
      const visible = (owned & (1 << i)) !== 0;
      s.plate.setVisible(visible).setX(x);
      s.icon.setVisible(visible).setX(x + SLOT_W / 2);
      s.sweep.setVisible(false).setX(x + SLOT_W / 2);
      s.flash.setVisible(false).setX(x + SLOT_W / 2);
      for (let p = 0; p < MAX_RANK; p++)
        s.pips[p]
          .setVisible(visible)
          .setX(x + (SLOT_W - MAX_RANK * PIP.w - (MAX_RANK - 1) * PIP.gap) / 2 + p * (PIP.w + PIP.gap));
      s.frame = -1;
      s.rank = -1;
      if (visible) x += SLOT_W + GAP;
    }
  }
}

function slot(scene: Phaser.Scene, layer: UiLayer, id: SkillId): Slot {
  // Only "sweep" has numbered frames; the others are single-frame textures.
  const image = (key: string, depth: number, frame?: number) =>
    layer.ui(scene.add.image(0, ICON_Y, key, frame).setScale(2).setDepth(depth).setVisible(false));
  const pips: Phaser.GameObjects.Image[] = [];
  for (let p = 0; p < MAX_RANK; p++) {
    const pip = rect(scene, layer, {
      x: 0,
      y: PIP.y,
      w: PIP.w,
      h: PIP.h,
      tint: TINT.glyph,
      depth: DEPTH + 1,
    });
    pips.push(pip.setVisible(false));
  }
  return {
    plate: rect(scene, layer, {
      x: 0,
      y: TOP,
      w: SLOT_W,
      h: SLOT_H,
      tint: TINT.outline,
      depth: DEPTH,
      alpha: 0.8,
    }).setVisible(false),
    icon: image(`icon-${id}`, DEPTH + 1),
    sweep: image("sweep", DEPTH + 2, 0),
    flash: image("429", DEPTH + 3),
    pips,
    rank: -1,
    frame: -1,
  };
}

/** Lights one pip per rank in Hakui's colour. */
function showRank(s: Slot, rank: number) {
  for (let p = 0; p < MAX_RANK; p++) s.pips[p].setTint(p < rank ? TINT.hakui : TINT.glyph);
}
