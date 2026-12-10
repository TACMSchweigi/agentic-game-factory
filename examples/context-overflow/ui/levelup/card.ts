import type Phaser from "phaser";
import { COLOR, TEXT } from "../../design/tokens";
import type { Run } from "../../domain/run";
import { MAX_RANK, SKILLS, UPGRADES, type ChoiceId, isSkill } from "../../domain/skills";
import { changes } from "../../domain/stats";

export const CARD_W = 240;
export const CARD_H = 196;
const PAD = 10;
const LINES = 4;
const LINE_H = 16;
const STATS_Y = 98;
const SPECIAL_Y = STATS_Y + LINES * LINE_H + 6;

type Line = { label: Phaser.GameObjects.Text; now: Phaser.GameObjects.Text; next: Phaser.GameObjects.Text };

/**
 * The texts of one level-up card: name, tag, description, then one line per value the pick changes, the value
 * before in red and after in green, or both in the text colour where the pick leaves it as it is.
 */
export class Card {
  private readonly name: Phaser.GameObjects.Text;
  private readonly tag: Phaser.GameObjects.Text;
  private readonly text: Phaser.GameObjects.Text;
  private readonly special: Phaser.GameObjects.Text;
  private readonly lines: Line[] = [];
  private readonly right: number;

  constructor(
    scene: Phaser.Scene,
    x: number,
    top: number,
    add: <T extends Phaser.GameObjects.Text>(t: T) => T,
  ) {
    const text = (dx: number, dy: number, style: Phaser.Types.GameObjects.Text.TextStyle = TEXT) =>
      add(scene.add.text(x + dx, top + dy, "", style));
    this.right = x + CARD_W - PAD;
    this.name = text(PAD + 28, PAD + 4);
    this.tag = text(PAD, 42, { ...TEXT, color: COLOR.hakuiLight });
    this.text = text(PAD, 62, { ...TEXT, wordWrap: { width: CARD_W - 2 * PAD }, lineSpacing: 6 });
    for (let k = 0; k < LINES; k++) {
      const y = STATS_Y + k * LINE_H;
      this.lines.push({ label: text(PAD, y), now: text(0, y), next: text(0, y) });
    }
    this.special = text(PAD, SPECIAL_Y, {
      ...TEXT,
      color: COLOR.up,
      wordWrap: { width: CARD_W - 2 * PAD },
      lineSpacing: 6,
    });
  }

  show(run: Run, id: ChoiceId) {
    if (isSkill(id)) {
      const rank = run.ranks[id];
      this.name.setText(SKILLS[id].name);
      this.tag.setText(rank === 0 ? "NEW" : `RANK ${rank} > ${rank + 1}`);
      this.text.setText(SKILLS[id].text);
      this.special.setText(rank + 1 === MAX_RANK ? `+ ${SKILLS[id].special}` : "");
    } else {
      this.name.setText(UPGRADES[id].name);
      this.tag.setText(`UPGRADE ${run.upgrades[id]} > ${run.upgrades[id] + 1}`);
      this.text.setText(UPGRADES[id].text);
      this.special.setText("");
    }
    const stats = changes(run, id);
    this.lines.forEach((line, k) => {
      const stat = stats[k];
      line.label.setText(stat ? stat.label : "");
      line.now.setText(stat ? `${stat.now} >` : "");
      line.next.setText(stat ? stat.next : "");
      const same = !stat || stat.now === stat.next;
      line.now.setColor(same || stat.now === "-" ? COLOR.text : stat.cost ? COLOR.token : COLOR.error);
      line.next.setColor(same ? COLOR.text : stat.cost ? COLOR.token : COLOR.up);
      // Right-aligned by hand: the next value against the card's edge, the value before it to its left.
      line.next.setX(this.right - line.next.width);
      line.now.setX(line.next.x - 8 - line.now.width);
    });
  }
}
