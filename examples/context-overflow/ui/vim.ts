import type Phaser from "phaser";
import { COLOR, HEIGHT, TINT, WIDTH } from "../design/tokens";
import { label, recolor, rect } from "./hud/parts";
import type { UiLayer } from "./layer";

// A terminal of 60 columns and 27 rows: the 8 px pixel font at twice its size, with 2 px of air above and below.
export const COL = 16;
export const ROW = 20;
const COLS = WIDTH / COL;
const ROWS = HEIGHT / ROW;

/** `text` with "fl" as two letters: the font draws it as one, a column too narrow. */
export const columns = (text: string) => text.replaceAll("fl", "f\u200cl");

/** Text on the terminal's grid, at column `col` of row `row`. */
export function cell(scene: Phaser.Scene, layer: UiLayer, col: number, row: number, color = COLOR.text) {
  return label(scene, layer, col * COL, row * ROW + 2, 10)
    .setScale(2)
    .setColor(color);
}

/** The frame of a screen in Vim's look: tildes down the left side, the status line and the command line. */
export class VimFrame {
  private readonly tildes: Phaser.GameObjects.Text[] = [];
  private readonly status: Phaser.GameObjects.Text;
  private readonly command: Phaser.GameObjects.Text;
  private readonly cursor: Phaser.GameObjects.Image;

  constructor(scene: Phaser.Scene, layer: UiLayer) {
    const bar = (ROWS - 2) * ROW;
    rect(scene, layer, { x: 0, y: bar, w: WIDTH, h: ROW, tint: TINT.text, depth: 5 });
    for (let row = 0; row < ROWS - 2; row++)
      this.tildes.push(cell(scene, layer, 0, row, COLOR.token).setText("~"));
    this.status = cell(scene, layer, 0, ROWS - 2, COLOR.ide);
    this.command = cell(scene, layer, 0, ROWS - 1);
    this.cursor = rect(scene, layer, {
      x: 0,
      y: bar + ROW + 1,
      w: COL - 2,
      h: ROW - 4,
      tint: TINT.text,
      depth: 10,
    });
  }

  /** Shows `lines` numbered lines above the tildes, `left` and `right` on the status line and `command` below it. */
  show(lines: number, left: string, right: string, command: string) {
    this.tildes.forEach((tilde, row) => {
      const numbered = row < lines;
      tilde.setText(numbered ? String(row + 1).padStart(3) : "~");
      recolor(tilde, numbered ? COLOR.dim : COLOR.token);
    });
    this.status.setText(` ${left}${right.padStart(COLS - left.length - 2)}`);
    this.command.setText(columns(command));
    this.cursor.setX(command.length * COL);
  }

  blink(on: boolean) {
    this.cursor.setVisible(on);
  }
}
