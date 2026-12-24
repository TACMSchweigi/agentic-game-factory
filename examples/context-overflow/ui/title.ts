import type Phaser from "phaser";
import { COLOR, TEXT, TINT, WIDTH } from "../design/tokens";
import { recolor, rect } from "./hud/parts";
import type { UiLayer } from "./layer";
import { cell, COL, ROW } from "./vim";

export const MENU = ["start", "rules", "settings"] as const;
const ABOUT = {
  start: "to start a new run",
  rules: "to spend your merged PRs",
  settings: "for sound and screen",
};

const MENU_COL = 10;
const MENU_ROW = 16;

/** The title in the look of Vim's intro screen: Hakui, the game's name and the menu, the row under the cursor marked. */
export class TitlePanel {
  private readonly hakui: Phaser.GameObjects.Image;
  private readonly mark: Phaser.GameObjects.Image;
  private readonly commands: Phaser.GameObjects.Text[];
  private readonly parts: (Phaser.GameObjects.Image | Phaser.GameObjects.Text)[];

  constructor(scene: Phaser.Scene, layer: UiLayer) {
    const centred = (row: number, text: string, scale: number, color: string) =>
      layer.ui(
        scene.add
          .text(WIDTH / 2, row * ROW, text, { ...TEXT, color })
          .setOrigin(0.5, 0)
          .setScale(scale)
          .setDepth(10),
      );
    this.hakui = layer.ui(
      scene.add
        .image(WIDTH / 2, 4.5 * ROW, "hakui", 0)
        .setScale(8)
        .setDepth(10),
    );
    this.mark = rect(scene, layer, {
      x: (MENU_COL - 1) * COL,
      y: 0,
      w: WIDTH - 2 * (MENU_COL - 1) * COL,
      h: ROW,
      tint: TINT.code,
      depth: 5,
    });
    this.commands = MENU.map((id, n) =>
      cell(scene, layer, MENU_COL, MENU_ROW + 1.5 * n).setText(`:${id}<Enter>`),
    );
    this.parts = [
      this.hakui,
      this.mark,
      ...this.commands,
      ...MENU.map((id, n) => cell(scene, layer, MENU_COL + 17, MENU_ROW + 1.5 * n).setText(ABOUT[id])),
      centred(8.5, "CONTEXT OVERFLOW", 6, COLOR.hakui),
      centred(12, "one small coding agent, endless exceptions", 2, COLOR.text),
      centred(13.5, "survive, level up, mind your context window", 2, COLOR.dim),
      centred(22, "UP/DOWN: SELECT  ENTER: OPEN  M: MUTE", 2, COLOR.dim),
    ];
  }

  /** Marks menu row `selected`. */
  show(selected: number) {
    for (const part of this.parts) part.setVisible(true);
    this.mark.setY((MENU_ROW + 1.5 * selected) * ROW - 1);
    this.commands.forEach((text, n) => recolor(text, n === selected ? COLOR.hakuiLight : COLOR.token));
  }

  hide() {
    for (const part of this.parts) part.setVisible(false);
  }

  /** Blinks the cursor over Hakui's head. */
  blink(on: boolean) {
    this.hakui.setFrame(on ? 0 : 1);
  }
}
