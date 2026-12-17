import type Phaser from "phaser";
import { SHARP } from "../design/art";
import { COLOR, TEXT, TINT } from "../design/tokens";
import type { BuildSite } from "../domain/site";
import { RESET, WILD } from "../domain/site-layout";

const LOOK = {
  waiting: { tint: TINT.spark, color: COLOR.spark },
  open: { tint: TINT.spark, color: COLOR.spark },
  reset: { tint: TINT.spark, color: COLOR.spark },
  failed: { tint: TINT.error, color: COLOR.error },
  built: { tint: TINT.up, color: COLOR.up },
};
// A line that snaps in glides up to its slot at this many px per ms, so the player sees which one it took.
const GLIDE = 1;
// Where the words stand inside the fence: above it, the HUD's clock would cover them while Hakui is at the lower lines. A
// wild method is so tall that they also move below it while Hakui is in the lower half.
const WORD = { mild: 18, above: 11, below: 289 };

/**
 * Shows a build site on the floor: its fence in the state's colour, the method, the loose lines, the reset pad, which
 * fills while Hakui stands on it, and the build's word.
 */
export class SiteView {
  private readonly site: BuildSite;
  private readonly fence: Phaser.GameObjects.Image;
  private readonly method: Phaser.GameObjects.Image;
  private readonly lines: Phaser.GameObjects.Image[] = [];
  private readonly word: Phaser.GameObjects.Text;
  private readonly reset: Phaser.GameObjects.Text;
  private readonly resetFill: Phaser.GameObjects.Image;
  private shown: BuildSite["state"] = "waiting";

  constructor(scene: Phaser.Scene, site: BuildSite) {
    this.site = site;
    const image = (key: string, depth: number) =>
      scene.add.image(0, 0, key).setOrigin(0).setDepth(depth).setVisible(false);
    this.fence = image(`fence-${site.kind.name}`, -5);
    this.method = image(`method-${site.puzzle.name}`, 1).setScale(SHARP);
    for (const { line } of site.pieces)
      this.lines.push(image(`line-${site.puzzle.name}-${line}`, 3).setScale(SHARP));
    this.word = scene.add.text(0, 0, "", { ...TEXT, align: "center", lineSpacing: 4 }).setDepth(4);
    this.resetFill = image("pixel", -4).setTint(TINT.hakuiDark);
    this.reset = scene.add.text(0, 0, "RESET", TEXT).setDepth(-3).setVisible(false);
  }

  /** Shows `ms` more of the site, with Hakui at height `hakuiY`. */
  update(ms: number, hakuiY: number) {
    const { site } = this;
    if (site.state === "waiting") return;
    if (site.state !== this.shown) this.show((this.shown = site.state));
    const below = hakuiY > site.y + site.kind.h / 2;
    this.word.y = site.y + (site.kind !== WILD ? WORD.mild : below ? WORD.below : WORD.above);
    for (let i = 0; i < this.lines.length; i++) {
      const line = this.lines[i];
      const { x, y, slot } = site.pieces[i];
      const reach = slot < 0 ? Infinity : Math.ceil(GLIDE * ms);
      line.x += Math.max(-reach, Math.min(reach, Math.round(x) - line.x));
      line.y += Math.max(-reach, Math.min(reach, Math.round(y) - line.y));
    }
    this.resetFill.setScale(site.resetting * (RESET.w - 2), RESET.h - 2);
  }

  destroy() {
    for (const part of [this.fence, this.method, ...this.lines, this.word, this.reset, this.resetFill])
      part.destroy();
  }

  private show(state: BuildSite["state"]) {
    const { site } = this;
    const { tint, color } = LOOK[state];
    this.fence.setPosition(site.x, site.y).setTint(tint).setVisible(true);
    this.method.setPosition(site.x + site.slab.x, site.y + site.slab.y).setVisible(true);
    this.resetFill.setPosition(site.x + RESET.x + 1, site.y + RESET.y + 1).setVisible(true);
    this.reset.setPosition(site.x + RESET.x + 4, site.y + RESET.y + 8).setVisible(true);
    // A finished build keeps only its method's lines: the decoys go.
    for (let i = 0; i < this.lines.length; i++)
      this.lines[i].setVisible(state !== "built" || site.pieces[i].slot >= 0);
    if (state === "failed") this.word.setText(site.error);
    else if (state === "built") this.word.setText("BUILD SUCCESSFUL");
    else {
      const { lines, decoys } = site.puzzle;
      const which = decoys.length ? `THE ${lines.length} LINES THAT BELONG` : `ALL ${lines.length} LINES`;
      this.word.setText(`SHOVE IN ${which}, FIRST LINE FIRST`);
    }
    this.word.setColor(color).setX(site.x + Math.round((site.kind.w - this.word.width) / 2));
  }
}
