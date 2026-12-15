import type Phaser from "phaser";
import { COLOR, TEXT } from "../../design/tokens";
import type { CardContent } from "../../domain/cards";
import type { Stat } from "../../domain/stats";

export const CARD_W = 240;
export const CARD_H = 196;
const PAD = 10;
const LINES = 4;
const LINE_H = 16;
const STATS_Y = 98;
const SPECIAL_Y = STATS_Y + LINES * LINE_H + 6;

type Line = { label: Phaser.GameObjects.Text; now: Phaser.GameObjects.Text; next: Phaser.GameObjects.Text };

/**
 * The texts of one card: name, tag, description, then one line per value the pick changes, the value before in red
 * and after in green, or both in the text colour where the pick leaves it as it is.
 */
export class Card {
  private readonly name: Phaser.GameObjects.Text;
  private readonly tag: Phaser.GameObjects.Text;
  // "OVERFLOW" at the right end of the tag's line, where a pick needs /compact first.
  private readonly overflow: Phaser.GameObjects.Text;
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
    this.tag = text(PAD, 42).setColor(COLOR.hakuiLight);
    this.overflow = text(0, 42).setColor(COLOR.spark);
    this.text = text(PAD, 62, { ...TEXT, wordWrap: { width: CARD_W - 2 * PAD }, lineSpacing: 6 });
    for (let k = 0; k < LINES; k++) {
      const y = STATS_Y + k * LINE_H;
      this.lines.push({ label: text(PAD, y), now: text(0, y), next: text(0, y) });
    }
    this.special = text(PAD, SPECIAL_Y, {
      ...TEXT,
      wordWrap: { width: CARD_W - 2 * PAD },
      lineSpacing: 6,
    });
  }

  show(card: CardContent) {
    this.name.setText(card.name);
    this.tag.setText(card.tag);
    this.overflow.setText(card.warn ? "OVERFLOW" : "");
    this.overflow.setX(this.right - this.overflow.width);
    this.text.setText(card.text);
    this.special.setText(card.special).setColor(card.loss ? COLOR.error : COLOR.up);
    this.lines.forEach((line, k) => {
      const stat = card.stats[k];
      line.label.setText(stat ? stat.label : "");
      line.now.setText(stat ? `${stat.now} >` : "");
      line.next.setText(stat ? stat.next : "");
      if (stat) paint(line, stat, card);
      else line.now.setColor(COLOR.text);
      // Right-aligned by hand: the next value against the card's edge, the value before it to its left.
      line.next.setX(this.right - line.next.width);
      line.now.setX(line.next.x - 8 - line.now.width);
    });
  }
}

/** Colours a stat line: an unchanged value plainly, a cost in the context bar's blue, else before and after. */
function paint(line: Line, stat: Stat, card: CardContent) {
  const same = stat.now === stat.next;
  const [before, after] = card.loss || stat.worse ? [COLOR.up, COLOR.error] : [COLOR.error, COLOR.up];
  line.now.setColor(same || stat.now === "-" ? COLOR.text : stat.cost ? COLOR.token : before);
  // An overflowing context cost shows in the context rot's amber.
  const cost = card.warn ? COLOR.spark : COLOR.token;
  line.next.setColor(same || stat.next === "-" ? COLOR.text : stat.cost ? cost : after);
}
