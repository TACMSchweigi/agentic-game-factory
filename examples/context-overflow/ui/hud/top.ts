import type Phaser from "phaser";
import { COLOR, TINT, WIDTH } from "../../design/tokens";
import { HYPER } from "../../domain/enemies";
import type { Run } from "../../domain/run";
import type { UiLayer } from "../layer";
import { clock, label, rect } from "./parts";

const DEPTH = 100;
const XP_H = 5;
// The row under the XP bar: level, HP bar and HP numbers on one dark plate, the 8 px font's top at TEXT_Y.
const ROW_Y = 7;
const ROW_H = 14;
const TEXT_Y = ROW_Y + 3;
const HP_BAR = { x: 50, y: ROW_Y + 4, w: 100, h: 6 };
const HP_TEXT_X = HP_BAR.x + HP_BAR.w + 6;
// Wide enough for "HP 999/999".
const ROW_W = HP_TEXT_X + 84;
const PAD = 4;
// The context row under it, the same bar and text columns; the bar turns amber where context rot sets in.
const CTX_Y = ROW_Y + ROW_H;
const CTX_BAR = { ...HP_BAR, y: CTX_Y + 4 };
const PLATE_ALPHA = 0.8;

/** The top of the HUD: XP bar and level, HP and context bars, survival timer and kills. */
export class TopBar {
  private readonly xpFill: Phaser.GameObjects.Image;
  private readonly hpFill: Phaser.GameObjects.Image;
  private readonly level: Phaser.GameObjects.Text;
  private readonly hp: Phaser.GameObjects.Text;
  private readonly timer: Phaser.GameObjects.Text;
  private readonly timerPlate: Phaser.GameObjects.Image;
  private readonly kills: Phaser.GameObjects.Text;
  private readonly ctxFill: Phaser.GameObjects.Image;
  private readonly ctx: Phaser.GameObjects.Text;
  private readonly killsPlate: Phaser.GameObjects.Image;
  // The values on screen, so a text is redrawn only when its number changed.
  private readonly shown = {
    xp: -1,
    level: -1,
    hp: -1,
    maxHp: -1,
    second: -1,
    kills: -1,
    context: -1,
    hyper: false,
  };

  constructor(scene: Phaser.Scene, layer: UiLayer) {
    rect(scene, layer, { x: 0, y: 0, w: WIDTH, h: XP_H, tint: TINT.outline, depth: DEPTH });
    this.xpFill = rect(scene, layer, { x: 0, y: 0, w: 0, h: XP_H, tint: TINT.token, depth: DEPTH + 1 });
    const plate = { tint: TINT.outline, depth: DEPTH, alpha: PLATE_ALPHA };
    rect(scene, layer, { ...plate, x: 0, y: ROW_Y, w: ROW_W, h: 2 * ROW_H });
    rect(scene, layer, { ...CTX_BAR, tint: TINT.panel, depth: DEPTH + 1 });
    this.ctxFill = rect(scene, layer, { ...CTX_BAR, tint: TINT.token, depth: DEPTH + 2 });
    label(scene, layer, PAD + 2, CTX_Y + 3, DEPTH + 3).setText("CTX");
    this.ctx = label(scene, layer, HP_TEXT_X, CTX_Y + 3, DEPTH + 3);
    rect(scene, layer, { ...HP_BAR, tint: TINT.panel, depth: DEPTH + 1 });
    this.hpFill = rect(scene, layer, { ...HP_BAR, tint: TINT.error, depth: DEPTH + 2 });
    this.level = label(scene, layer, PAD + 2, TEXT_Y, DEPTH + 3);
    this.hp = label(scene, layer, HP_TEXT_X, TEXT_Y, DEPTH + 3);
    this.timerPlate = rect(scene, layer, { ...plate, x: 0, y: ROW_Y, w: 0, h: ROW_H + 8 });
    this.timer = label(scene, layer, WIDTH / 2, ROW_Y + 3, DEPTH + 3)
      .setOrigin(0.5, 0)
      .setScale(2);
    this.killsPlate = rect(scene, layer, { ...plate, x: 0, y: ROW_Y, w: 0, h: ROW_H });
    this.kills = label(scene, layer, WIDTH - PAD - 2, TEXT_Y, DEPTH + 3).setOrigin(1, 0);
  }

  /** True when x, y on the UI grid is over the context row. */
  overContext(x: number, y: number) {
    return x < ROW_W && y >= CTX_Y && y < CTX_Y + ROW_H;
  }

  /** Where a tooltip below the context row starts. */
  get belowContext() {
    return CTX_Y + ROW_H + PAD;
  }

  update(run: Run) {
    const { shown } = this;
    const xp = run.xp / run.xpToNext;
    if (xp !== shown.xp) this.xpFill.scaleX = WIDTH * Math.min(1, (shown.xp = xp));
    if (run.level !== shown.level) this.level.setText(`LV ${(shown.level = run.level)}`);
    const hp = Math.ceil(run.hp);
    if (hp !== shown.hp || run.maxHp !== shown.maxHp) {
      shown.hp = hp;
      shown.maxHp = run.maxHp;
      this.hpFill.scaleX = (HP_BAR.w * hp) / run.maxHp;
      this.hp.setText(`HP ${hp}/${run.maxHp}`);
    }
    if (run.context !== shown.context) {
      const context = (shown.context = run.context);
      const max = run.maxContext;
      this.ctxFill.scaleX = (CTX_BAR.w * Math.min(context, max)) / max;
      this.ctxFill.setTint(run.rotting ? TINT.spark : TINT.token);
      this.ctx.setText(`${context}K/${max}K`);
    }
    const second = Math.floor(run.seconds);
    if (second !== shown.second) {
      const hyper = second >= HYPER;
      if (hyper !== shown.hyper) {
        shown.hyper = hyper;
        this.timer.setColor(hyper ? COLOR.error : COLOR.text);
      }
      this.timer.setText(clock((shown.second = second)));
      const w = this.timer.displayWidth + 2 * PAD;
      this.timerPlate.setPosition(WIDTH / 2 - w / 2, ROW_Y).setScale(w, this.timer.displayHeight + PAD);
    }
    if (run.kills !== shown.kills) {
      this.kills.setText(`KILLS ${(shown.kills = run.kills)}`);
      const w = this.kills.width + 2 * PAD;
      this.killsPlate.setPosition(WIDTH - w, ROW_Y).setScale(w, ROW_H);
    }
  }
}
