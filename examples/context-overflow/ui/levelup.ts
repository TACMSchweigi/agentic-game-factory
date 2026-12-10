import type Phaser from "phaser";
import { COLOR, HEIGHT, TEXT, TINT, WIDTH } from "../design/tokens";
import type { Run } from "../domain/run";
import { isSkill, SKILLS, UPGRADES } from "../domain/skills";
import { onKey } from "../systems/keys";
import type { UiLayer } from "./layer";

const CARDS = 3;
const CARD_W = 240;
const CARD_H = 150;
const GAP = 24;
const LEFT = (WIDTH - CARDS * CARD_W - (CARDS - 1) * GAP) / 2;
const TOP = 195;
const PAD = 10;
const OUTLINE = 2;
const DEPTH = 200;

const PICK: Record<string, number> = { Digit1: 0, Digit2: 1, Digit3: 2, Numpad1: 0, Numpad2: 1, Numpad3: 2 };
const MOVE: Record<string, number> = { ArrowLeft: -1, KeyA: -1, ArrowRight: 1, KeyD: 1 };
const CONFIRM = new Set(["Enter", "NumpadEnter", "Space"]);

type Shown = Phaser.GameObjects.GameObject &
  Phaser.GameObjects.Components.Depth &
  Phaser.GameObjects.Components.Visible;
type Card = { name: Phaser.GameObjects.Text; tag: Phaser.GameObjects.Text; text: Phaser.GameObjects.Text };

/** The "pick 1 of 3" panel of a level-up: three cards from `run.choices`, picked by number or by highlight. */
export class LevelUp {
  private readonly scene: Phaser.Scene;
  private readonly layer: UiLayer;
  private readonly onChoose: (index: number) => void;
  private readonly objects: Shown[] = [];
  private readonly cards: Card[] = [];
  private readonly outline: Phaser.GameObjects.Image;
  private shown = false;
  private count = 0;
  private highlight = 0;

  constructor(scene: Phaser.Scene, layer: UiLayer, onChoose: (index: number) => void) {
    this.scene = scene;
    this.layer = layer;
    this.onChoose = onChoose;
    this.add(
      scene.add.image(0, 0, "pixel").setOrigin(0).setScale(WIDTH, HEIGHT).setTint(TINT.ide).setAlpha(0.8),
    );
    this.outline = this.add(
      scene.add
        .image(0, TOP - OUTLINE, "pixel")
        .setOrigin(0)
        .setScale(CARD_W + 2 * OUTLINE, CARD_H + 2 * OUTLINE)
        .setTint(TINT.hakui),
    );
    this.add(
      scene.add
        .text(WIDTH / 2, TOP - 60, "LEVEL UP", TEXT)
        .setOrigin(0.5)
        .setScale(2),
    );
    this.add(
      scene.add.text(WIDTH / 2, TOP + CARD_H + 30, "1 2 3, OR ARROWS AND ENTER", TEXT).setOrigin(0.5, 0),
    );
    for (let i = 0; i < CARDS; i++) this.cards.push(this.card(i));
    this.setVisible(false);
    onKey(scene, "keydown", (event) => this.key(event));
  }

  /** Shows the offer in `run.choices`, the first card highlighted. */
  show(run: Run) {
    this.count = Math.min(CARDS, run.choices.length);
    for (let i = 0; i < this.count; i++) {
      const id = run.choices[i];
      const card = this.cards[i];
      if (isSkill(id)) {
        const rank = run.ranks[id];
        card.name.setText(SKILLS[id].name);
        card.tag.setText(rank === 0 ? "NEW" : `RANK ${rank} > ${rank + 1}`);
        card.text.setText(SKILLS[id].text);
      } else {
        card.name.setText(UPGRADES[id].name);
        card.tag.setText("UPGRADE");
        card.text.setText(UPGRADES[id].text);
      }
    }
    this.setVisible(true);
    this.select(0);
  }

  hide() {
    this.setVisible(false);
  }

  private key(event: KeyboardEvent) {
    // A held key repeats: without this, holding Enter would pick through every pending level-up at once.
    if (!this.shown || event.repeat) return;
    const { code } = event;
    if (code in PICK) this.pick(PICK[code]);
    else if (code in MOVE) this.select((this.highlight + MOVE[code] + this.count) % this.count);
    else if (CONFIRM.has(code)) this.pick(this.highlight);
  }

  private pick(index: number) {
    if (index < this.count) this.onChoose(index);
  }

  private select(index: number) {
    this.highlight = index;
    this.outline.x = LEFT + index * (CARD_W + GAP) - OUTLINE;
  }

  private setVisible(visible: boolean) {
    this.shown = visible;
    for (const obj of this.objects) obj.setVisible(visible);
  }

  private card(i: number): Card {
    const x = LEFT + i * (CARD_W + GAP);
    const { scene } = this;
    this.add(scene.add.image(x, TOP, "pixel").setOrigin(0).setScale(CARD_W, CARD_H).setTint(TINT.glyph));
    this.add(scene.add.text(x + PAD, TOP + PAD, String(i + 1), { ...TEXT, color: COLOR.hakui }).setScale(2));
    return {
      name: this.add(scene.add.text(x + PAD + 28, TOP + PAD + 4, "", TEXT)),
      tag: this.add(scene.add.text(x + PAD, TOP + 42, "", { ...TEXT, color: COLOR.hakuiLight })),
      text: this.add(
        scene.add.text(x + PAD, TOP + 64, "", {
          ...TEXT,
          wordWrap: { width: CARD_W - 2 * PAD },
          lineSpacing: 6,
        }),
      ),
    };
  }

  private add<T extends Shown>(obj: T): T {
    this.objects.push(obj);
    // Later objects draw above earlier ones: backdrop, outline, then each card and its texts.
    return this.layer.ui(obj.setDepth(DEPTH + this.objects.length));
  }
}
