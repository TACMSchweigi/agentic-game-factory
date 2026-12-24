import type Phaser from "phaser";
import { COLOR, HEIGHT, TEXT, TINT, WIDTH } from "../design/tokens";
import type { CardContent } from "../domain/cards";
import { BACK, CONFIRM, onKey, SIDEWAYS } from "../systems/keys";
import { Card, CARD_H, CARD_W } from "./choices/card";
import { rect } from "./hud/parts";
import type { UiLayer } from "./layer";

const CARDS = 3;
const GAP = 24;
const LEFT = (WIDTH - CARDS * CARD_W - (CARDS - 1) * GAP) / 2;
const TOP = 160;
const PAD = 10;
const OUTLINE = 2;
const DEPTH = 200;
// A new screen slides in from this far to the side while it fades in.
const SLIDE = 120;
const SLIDE_MS = 220;

const PICK: Record<string, number> = { Digit1: 0, Digit2: 1, Digit3: 2, Numpad1: 0, Numpad2: 1, Numpad3: 2 };

type Shown = Phaser.GameObjects.GameObject &
  Phaser.GameObjects.Components.Depth &
  Phaser.GameObjects.Components.Visible &
  Phaser.GameObjects.Components.Transform &
  Phaser.GameObjects.Components.Alpha;

/**
 * The "pick 1 of 3" panel: the level-up's cards, /compact's skills and the summaries, picked by number or by
 * highlight; Esc or Backspace asks to step back. A new screen slides in from the side it comes from.
 */
export class Choices {
  private readonly scene: Phaser.Scene;
  private readonly layer: UiLayer;
  private readonly onChoose: (index: number) => void;
  private readonly onBack: () => void;
  private readonly backdrop: Phaser.GameObjects.Image;
  /** Everything that slides; `slots[i]` are card i's own objects, hidden when the screen has fewer cards. */
  private readonly moving: Shown[] = [];
  private readonly slots: Shown[][] = [];
  private readonly cards: Card[] = [];
  private readonly outline: Phaser.GameObjects.Image;
  private readonly title: Phaser.GameObjects.Text;
  private readonly hint: Phaser.GameObjects.Text;
  // The tween moves `slide.offset`; `applied` is the offset the objects stand at now.
  private readonly slide = { offset: 0 };
  private applied = 0;
  // How far right the cards stand of their places in a row of CARDS, so fewer of them are centred too.
  private inset = 0;
  private shown = false;
  private count = 0;
  /** The highlighted card. */
  highlight = 0;

  constructor(scene: Phaser.Scene, layer: UiLayer, onChoose: (index: number) => void, onBack: () => void) {
    this.scene = scene;
    this.layer = layer;
    this.onChoose = onChoose;
    this.onBack = onBack;
    this.backdrop = rect(scene, layer, {
      x: 0,
      y: 0,
      w: WIDTH,
      h: HEIGHT,
      tint: TINT.ide,
      depth: DEPTH,
      alpha: 0.8,
    });
    this.outline = this.add(
      scene.add
        .image(0, TOP - OUTLINE, "pixel")
        .setOrigin(0)
        .setScale(CARD_W + 2 * OUTLINE, CARD_H + 2 * OUTLINE)
        .setTint(TINT.hakui),
    );
    this.title = this.add(
      scene.add
        .text(WIDTH / 2, TOP - 60, "", TEXT)
        .setOrigin(0.5)
        .setScale(2),
    );
    this.hint = this.add(
      scene.add
        .text(WIDTH / 2, TOP + CARD_H + 30, "", { ...TEXT, align: "center", lineSpacing: 10 })
        .setOrigin(0.5, 0),
    );
    for (let i = 0; i < CARDS; i++) this.cards.push(this.card(i));
    this.setVisible(false);
    onKey(scene, "keydown", (event) => this.key(event));
  }

  /** Shows `cards` under `title`, the first highlighted; `from` 1 slides them in from the right, -1 from the left. */
  show(title: string, hint: string, cards: readonly CardContent[], from = 0) {
    this.scene.tweens.killTweensOf(this.slide);
    this.place(0);
    this.title.setText(title);
    this.hint.setText(hint);
    this.count = Math.min(CARDS, cards.length);
    // A card lays its texts out from its own place in the full row.
    this.centre(0);
    for (let i = 0; i < this.count; i++) this.cards[i].show(cards[i]);
    this.centre(((CARDS - this.count) * (CARD_W + GAP)) / 2);
    this.setVisible(true);
    this.select(0);
    if (!from) return;
    this.slide.offset = from * SLIDE;
    this.place(this.slide.offset);
    this.scene.tweens.add({
      targets: this.slide,
      offset: 0,
      duration: SLIDE_MS,
      ease: "Cubic.easeOut",
      onUpdate: () => this.place(this.slide.offset),
    });
  }

  hide() {
    this.scene.tweens.killTweensOf(this.slide);
    this.place(0);
    this.setVisible(false);
  }

  private key(event: KeyboardEvent) {
    // A held key repeats: without this, holding Enter would pick through every pending level-up at once.
    if (!this.shown || event.repeat) return;
    const { code } = event;
    if (code in PICK) this.pick(PICK[code]);
    else if (code in SIDEWAYS) this.select((this.highlight + SIDEWAYS[code] + this.count) % this.count);
    else if (CONFIRM.has(code)) this.pick(this.highlight);
    else if (BACK.has(code)) this.onBack();
  }

  private pick(index: number) {
    if (index < this.count) this.onChoose(index);
  }

  /** Highlights the card at `index`. */
  select(index: number) {
    this.highlight = index;
    this.outline.x = LEFT + this.inset + index * (CARD_W + GAP) - OUTLINE + this.applied;
  }

  private centre(inset: number) {
    for (const slot of this.slots) for (const obj of slot) obj.setX(obj.x + inset - this.inset);
    this.inset = inset;
  }

  /** Moves everything that slides to `offset` px from its place, fading it with the distance. */
  private place(offset: number) {
    const dx = offset - this.applied;
    const alpha = 1 - Math.abs(offset) / SLIDE;
    for (const obj of this.moving) obj.setX(obj.x + dx).setAlpha(alpha);
    this.applied = offset;
  }

  private setVisible(visible: boolean) {
    this.shown = visible;
    this.backdrop.setVisible(visible);
    for (const obj of this.moving) obj.setVisible(visible);
    for (let i = this.count; i < CARDS; i++) for (const obj of this.slots[i]) obj.setVisible(false);
  }

  private card(i: number): Card {
    const x = LEFT + i * (CARD_W + GAP);
    const { scene } = this;
    const slot: Shown[] = [];
    this.slots.push(slot);
    const own = <T extends Shown>(obj: T) => {
      slot.push(obj);
      return this.add(obj);
    };
    own(scene.add.image(x, TOP, "pixel").setOrigin(0).setScale(CARD_W, CARD_H).setTint(TINT.panel));
    own(scene.add.text(x + PAD, TOP + PAD, String(i + 1), { ...TEXT, color: COLOR.hakui }).setScale(2));
    return new Card(scene, x, TOP, own);
  }

  private add<T extends Shown>(obj: T): T {
    this.moving.push(obj);
    // Later objects draw above earlier ones: backdrop, outline, then each card and its texts.
    return this.layer.ui(obj.setDepth(DEPTH + this.moving.length));
  }
}
