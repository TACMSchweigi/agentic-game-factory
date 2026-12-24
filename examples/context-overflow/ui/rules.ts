import type Phaser from "phaser";
import { COLOR, HEIGHT, TEXT, TINT, WIDTH } from "../design/tokens";
import type { Save } from "../domain/prs";
import { price, RULE_IDS, RULES, type RuleId, ruleBonus } from "../domain/rules";
import { rect } from "./hud/parts";
import type { UiLayer } from "./layer";

// Above the crash panel, which stays up underneath.
const DEPTH = 160;
const LEFT = 64;
const ROW_Y = 150;
const ROW_H = 26;

function amount(id: RuleId, value: number) {
  if (id === "context") return `+${value}K`;
  if (id === "retry") return `+${value}`;
  return `+${Math.round(value * 100)}%`;
}

function rowColor(selected: boolean, cost: number | undefined, prs: number) {
  if (selected) return COLOR.hakui;
  if (cost === undefined) return COLOR.up;
  return cost > prs ? COLOR.dim : COLOR.text;
}

/**
 * The rules screen between runs: every `.rules/*.md` file with its rank, what its next rank adds and costs, and the
 * merged PRs to spend. The scene moves the cursor and buys; this panel only draws.
 */
export class RulesPanel {
  /** The rule file under the cursor. */
  selected: RuleId = RULE_IDS[0];
  private readonly parts: (Phaser.GameObjects.Image | Phaser.GameObjects.Text)[] = [];
  private readonly prs: Phaser.GameObjects.Text;
  private readonly rows: Phaser.GameObjects.Text[] = [];
  private readonly detail: Phaser.GameObjects.Text;

  constructor(scene: Phaser.Scene, layer: UiLayer) {
    const text = (x: number, y: number, value: string, color = COLOR.text) =>
      layer.ui(
        scene.add
          .text(x, y, value, { ...TEXT, color, lineSpacing: 6 })
          .setScale(2)
          .setDepth(DEPTH + 10),
      );
    this.parts.push(
      rect(scene, layer, { x: 0, y: 0, w: WIDTH, h: HEIGHT, tint: TINT.ide, depth: DEPTH }),
      text(LEFT, 70, ".RULES/", COLOR.hakui),
    );
    this.prs = text(600, 70, " ");
    for (let n = 0; n < RULE_IDS.length; n++) this.rows.push(text(LEFT, ROW_Y + n * ROW_H, " "));
    this.detail = text(LEFT, ROW_Y + RULE_IDS.length * ROW_H + 20, " ", COLOR.token);
    this.parts.push(
      this.prs,
      ...this.rows,
      this.detail,
      text(LEFT, 460, "UP/DOWN: SELECT  ENTER: BUY\nBACKSPACE: BACK  R: NEW SESSION", COLOR.dim),
    );
    this.hide();
  }

  /** Draws every rule file as `save` has it, the cursor's row highlighted. */
  show(save: Save) {
    this.prs.setText(`MERGED PRS ${save.prs}`);
    RULE_IDS.forEach((id, n) => {
      const rule = RULES[id];
      const rank = save.rules[id];
      const cost = price(id, rank);
      const next =
        cost === undefined
          ? "MAX"
          : `${amount(id, rule.steps[rank]).padEnd(5)} ${rule.text.padEnd(17)} ${cost} PRS`;
      const selected = id === this.selected;
      const color = rowColor(selected, cost, save.prs);
      const cursor = selected ? ">" : " ";
      this.rows[n]
        .setText(`${cursor} ${rule.file.padEnd(14)} ${rank}/${rule.prices.length}  ${next}`)
        .setColor(color);
    });
    const rank = save.rules[this.selected];
    const rule = RULES[this.selected];
    this.detail.setText(
      rank ? `NOW ${amount(this.selected, ruleBonus(this.selected, rank))} ${rule.text}` : " ",
    );
    for (const part of this.parts) part.setVisible(true);
  }

  /** Moves the cursor `step` rows, wrapping around. */
  move(step: number) {
    const n = RULE_IDS.indexOf(this.selected) + step;
    this.selected = RULE_IDS[(n + RULE_IDS.length) % RULE_IDS.length];
  }

  hide() {
    for (const part of this.parts) part.setVisible(false);
  }
}
