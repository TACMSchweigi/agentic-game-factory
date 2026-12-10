import type Phaser from "phaser";
import { COLOR, TEXT, TINT, WIDTH } from "../../design/tokens";
import type { Run } from "../../domain/run";
import { MAX_RANK, type SkillId, SKILLS, type UpgradeId, UPGRADES } from "../../domain/skills";
import { skillValues, upgradeNow } from "../../domain/stats";
import type { UiLayer } from "../layer";
import { rect } from "./parts";

// Above the RELEASE chest's panel (220), whose rewards it also explains.
const DEPTH = 300;
const W = 236;
const PAD = 8;
const LINE_H = 14;
const BOTTOM = 440;

/** The tooltip of the pause screen and of a chest's rewards: what a hovered skill or upgrade does now, above the HUD's bottom row. */
export class Tooltip {
  private readonly plate: Phaser.GameObjects.Image;
  private readonly title: Phaser.GameObjects.Text;
  private readonly body: Phaser.GameObjects.Text;
  private id: SkillId | UpgradeId | undefined;

  constructor(scene: Phaser.Scene, layer: UiLayer) {
    this.plate = rect(scene, layer, {
      x: 0,
      y: 0,
      w: W,
      h: 0,
      tint: TINT.outline,
      depth: DEPTH,
      alpha: 0.95,
    });
    this.title = layer.ui(scene.add.text(0, 0, "", { ...TEXT, color: COLOR.hakui }).setDepth(DEPTH + 1));
    this.body = layer.ui(
      scene.add
        .text(0, 0, "", { ...TEXT, wordWrap: { width: W - 2 * PAD }, lineSpacing: LINE_H - 8 })
        .setDepth(DEPTH + 1),
    );
    this.plate.setVisible(false);
    this.title.setVisible(false);
    this.body.setVisible(false);
  }

  /**
   * Shows skill or upgrade `id` centred over x. It is called every paused frame, so it builds its texts only when the
   * hovered slot changed: nothing in the run changes while paused, and unpausing hides it.
   */
  show(run: Run, id: SkillId | UpgradeId, x: number) {
    if (id === this.id) return;
    this.id = id;
    const [title, lines] = id in SKILLS ? skill(run, id as SkillId) : upgrade(run, id as UpgradeId);
    this.title.setText(title);
    this.body.setText(lines);
    const h = PAD * 2 + LINE_H + this.body.height;
    const left = Math.max(4, Math.min(WIDTH - W - 4, Math.round(x - W / 2)));
    const top = BOTTOM - h;
    this.plate.setPosition(left, top).setScale(W, h).setVisible(true);
    this.title.setPosition(left + PAD, top + PAD).setVisible(true);
    this.body.setPosition(left + PAD, top + PAD + LINE_H).setVisible(true);
  }

  hide() {
    if (this.id === undefined) return;
    this.id = undefined;
    this.plate.setVisible(false);
    this.title.setVisible(false);
    this.body.setVisible(false);
  }
}

const row = (label: string, value: string) => `${label.padEnd(12)}${value}`;

function skill(run: Run, id: SkillId): [string, string[]] {
  const rank = run.ranks[id];
  const { name, text, special } = SKILLS[id];
  const values = skillValues(id, rank, run.cooldownFactor).map(({ label, value }) => row(label, value));
  const rank5 = rank === MAX_RANK ? `+ ${special}` : `RANK ${MAX_RANK}: ${special}`;
  return [`${name}  RANK ${rank}/${MAX_RANK}`, [text, "", ...values, "", rank5]];
}

function upgrade(run: Run, id: UpgradeId): [string, string[]] {
  const { name, text } = UPGRADES[id];
  const values = upgradeNow(run, id).map(({ label, value }) => row(label, value));
  return [`${name}  X${run.upgrades[id]}`, [text, "", ...values]];
}
