import type Phaser from "phaser";
import { COLOR, TINT, WIDTH } from "../design/tokens";
import { MAX_VOLUME, type SettingId, type Settings } from "../domain/settings";
import { recolor, rect } from "./hud/parts";
import type { UiLayer } from "./layer";
import { cell, COL, columns, ROW, type VimFrame } from "./vim";

/** The rows of the settings screen; fullscreen is the browser's state, not a saved setting. */
export const SETTING_ROWS = [
  "sound",
  "music",
  "fullscreen",
  "flashes",
  "shake",
  "numbers",
  "autopause",
] as const satisfies (SettingId | "fullscreen")[];

const LABEL = {
  sound: "sound volume",
  music: "music volume",
  fullscreen: "fullscreen",
  flashes: "bright flashes",
  shake: "screen shake",
  numbers: "damage numbers",
  autopause: "pause on lost focus",
};
const TEXT_COL = 4;
const COMMENT_COL = 23;
// The first setting's row, below the file's comment and a blank line.
const FIRST = 2;
const LINES = FIRST + SETTING_ROWS.length + 2;

/** The settings as a Vim script: a `set` line each, its comment saying in words what it does and how it stands. */
export class SettingsPanel {
  private readonly mark: Phaser.GameObjects.Image;
  private readonly commands: Phaser.GameObjects.Text[];
  private readonly comments: Phaser.GameObjects.Text[];
  private readonly parts: (Phaser.GameObjects.Image | Phaser.GameObjects.Text)[];

  constructor(scene: Phaser.Scene, layer: UiLayer) {
    this.mark = rect(scene, layer, {
      x: TEXT_COL * COL,
      y: 0,
      w: WIDTH - TEXT_COL * COL,
      h: ROW,
      tint: TINT.panel,
      depth: 5,
    });
    this.commands = SETTING_ROWS.map((_, n) => cell(scene, layer, TEXT_COL, FIRST + n));
    this.comments = SETTING_ROWS.map((_, n) => cell(scene, layer, COMMENT_COL, FIRST + n));
    this.parts = [
      this.mark,
      ...this.commands,
      ...this.comments,
      cell(scene, layer, TEXT_COL, 0, COLOR.dim).setText('" settings, kept in this browser'),
      cell(scene, layer, TEXT_COL, LINES - 1, COLOR.dim).setText(
        '" UP/DOWN: SELECT  LEFT/RIGHT: CHANGE  BACKSPACE: BACK',
      ),
    ];
    this.hide();
  }

  /** Shows every setting, row `selected` marked, and `frame` around them with the row's `set` command. */
  show(settings: Settings, fullscreen: boolean, selected: number, frame: VimFrame, muted: string) {
    for (const part of this.parts) part.setVisible(true);
    this.mark.setY((FIRST + selected) * ROW - 1);
    SETTING_ROWS.forEach((id, n) => {
      const value = id === "fullscreen" ? fullscreen : settings[id];
      const text = typeof value === "number" ? `${value * (100 / MAX_VOLUME)}%` : value ? "ON" : "OFF";
      const option = typeof value === "number" ? `${id}=${value}` : value ? id : `no${id}`;
      this.commands[n].setText(columns(`set ${option}`));
      recolor(this.commands[n], n === selected ? COLOR.hakuiLight : COLOR.text);
      this.comments[n].setText(columns(`" ${LABEL[id]}: ${text}`));
      recolor(this.comments[n], value ? COLOR.up : COLOR.dim);
      if (n === selected)
        frame.show(LINES, `settings.vim${muted}`, `${FIRST + n + 1},1  All`, `:set ${option}`);
    });
  }

  hide() {
    for (const part of this.parts) part.setVisible(false);
  }
}
