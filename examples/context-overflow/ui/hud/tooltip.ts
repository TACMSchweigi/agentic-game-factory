import type Phaser from "phaser";
import { COLOR, TEXT, TINT, WIDTH } from "../../design/tokens";
import { type ArtifactId, ARTIFACTS } from "../../domain/artifacts";
import { ROT_AT, ROT_CHANCE } from "../../domain/rot";
import type { Run } from "../../domain/run";
import { MAX_RANK, type SkillId, SKILLS, type UpgradeId, UPGRADES } from "../../domain/skills";
import { artifactNow, skillValues, upgradeNow } from "../../domain/stats";
import { PROJECTILE, SUMMARIES, SUMMARY_IDS, summaryPercent } from "../../domain/summaries";
import type { UiLayer } from "../layer";
import { rect } from "./parts";

// Above the RELEASE chest's panel (220), whose rewards it also explains.
const DEPTH = 300;
const W = 236;
const PAD = 8;
const LINE_H = 14;
const BOTTOM = 440;

type Owned = SkillId | UpgradeId | ArtifactId;

/**
 * The tooltip of the pause screen and of a chest's rewards: what a hovered skill, upgrade or artifact does now, above the HUD's
 * bottom row, or how context works, below the context bar.
 */
export class Tooltip {
  private readonly plate: Phaser.GameObjects.Image;
  private readonly title: Phaser.GameObjects.Text;
  private readonly body: Phaser.GameObjects.Text;
  private id: Owned | "context" | undefined;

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
   * Shows skill, upgrade or artifact `id` centred over x. It is called every paused frame, so it builds its texts only when the
   * hovered slot changed: nothing in the run changes while paused, and unpausing hides it.
   */
  show(run: Run, id: Owned, x: number) {
    if (id === this.id) return;
    this.id = id;
    const [title, lines] = texts(run, id);
    const left = Math.max(4, Math.min(WIDTH - W - 4, Math.round(x - W / 2)));
    this.place(title, lines, left, (h) => BOTTOM - h);
  }

  /** Shows how context works, and the summaries taken, below the HUD's context bar at `top`. */
  context(run: Run, top: number) {
    if (this.id === "context") return;
    this.id = "context";
    this.place(`CONTEXT  ${run.context}K/${run.maxContext}K`, contextLines(run), 4, () => top);
  }

  private place(title: string, lines: string[], left: number, top: (h: number) => number) {
    this.title.setText(title);
    this.body.setText(lines);
    const h = PAD * 2 + LINE_H + this.body.height;
    const y = top(h);
    this.plate.setPosition(left, y).setScale(W, h).setVisible(true);
    this.title.setPosition(left + PAD, y + PAD).setVisible(true);
    this.body.setPosition(left + PAD, y + PAD + LINE_H).setVisible(true);
  }

  hide() {
    if (this.id === undefined) return;
    this.id = undefined;
    this.plate.setVisible(false);
    this.title.setVisible(false);
    this.body.setVisible(false);
  }
}

function texts(run: Run, id: Owned): [string, string[]] {
  if (id in SKILLS) return skill(run, id as SkillId);
  return id in ARTIFACTS ? artifact(run, id as ArtifactId) : upgrade(run, id as UpgradeId);
}

const row = (label: string, value: string) => `${label.padEnd(12)}${value}`;

function skill(run: Run, id: SkillId): [string, string[]] {
  const rank = run.ranks[id];
  const { name, text, special } = SKILLS[id];
  const values = skillValues(id, rank, run).map(({ label, value }) => row(label, value));
  const rank5 = rank === MAX_RANK ? `+ ${special}` : `RANK ${MAX_RANK}: ${special}`;
  return [`${name}  RANK ${rank}/${MAX_RANK}`, [text, "", ...values, "", rank5]];
}

function upgrade(run: Run, id: UpgradeId): [string, string[]] {
  const { name, text } = UPGRADES[id];
  const values = upgradeNow(run, id).map(({ label, value }) => row(label, value));
  return [`${name}  X${run.upgrades[id]}`, [text, "", ...values]];
}

function artifact(run: Run, id: ArtifactId): [string, string[]] {
  const { name, text } = ARTIFACTS[id];
  const title = run.artifacts.wild === id ? `${name}  WILD` : name;
  return [title, [text, "", ...artifactNow(run, id).map(({ label, value }) => row(label, value))]];
}

function contextLines(run: Run): string[] {
  const taken = SUMMARY_IDS.filter((id) => run.summaries[id]).map((id) =>
    row(SUMMARIES[id].name, summaryPercent(id, run.summaries[id])),
  );
  if (run.projectile) taken.push(`${PROJECTILE.name}, DAMAGE -${Math.round((1 - PROJECTILE.damage) * 100)}%`);
  const max = run.maxContext;
  return [
    "EVERY SKILL RANK TAKES CONTEXT.",
    `OVER ${max * ROT_AT}K: CONTEXT ROT, ${ROT_CHANCE.from * 100}% OF SHOTS GO ASTRAY, ${ROT_CHANCE.full * 100}% AT ${max}K.`,
    `NOW: ${Math.round(run.rotChance * 100)}%.`,
    ...(run.log ? [`BUILD LOG: ${run.log}K UNTIL A BUILD SUCCEEDS.`] : []),
    `PAST ${max}K: /COMPACT HALVES A SKILL FOR A SUMMARY.`,
    ...(run.merged ? [] : [`GREP ${MAX_RANK} AND EDIT ${MAX_RANK} CAN MERGE INTO SED THERE.`]),
    ...(taken.length ? ["", "SUMMARIES", ...taken] : []),
  ];
}
