import type Phaser from "phaser";
import { SHARP } from "../design/art";
import { COLOR, TEXT, TINT } from "../design/tokens";
import { type BuildSite, SITE } from "../domain/site";

const LOOK = {
  waiting: { tint: TINT.spark, color: COLOR.spark },
  open: { tint: TINT.spark, color: COLOR.spark },
  failed: { tint: TINT.error, color: COLOR.error },
  built: { tint: TINT.up, color: COLOR.up },
};

/** Shows a build site on the floor: its fence in the state's colour, the method, the loose lines and the build's word. */
export class SiteView {
  private readonly site: BuildSite;
  private readonly fence: Phaser.GameObjects.Image;
  private readonly method: Phaser.GameObjects.Image;
  private readonly lines: Phaser.GameObjects.Image[] = [];
  private readonly word: Phaser.GameObjects.Text;
  private shown: BuildSite["state"] = "waiting";

  constructor(scene: Phaser.Scene, site: BuildSite) {
    this.site = site;
    const image = (key: string, depth: number) =>
      scene.add.image(0, 0, key).setOrigin(0).setDepth(depth).setVisible(false);
    this.fence = image("fence", -5);
    this.method = image(`method-${site.puzzle}`, 1).setScale(SHARP);
    for (const { line } of site.pieces)
      this.lines.push(image(`line-${site.puzzle}-${line}`, 3).setScale(SHARP));
    this.word = scene.add.text(0, 0, "", TEXT).setDepth(4);
  }

  update() {
    const { site } = this;
    if (site.state === "waiting") return;
    if (site.state !== this.shown) this.show((this.shown = site.state));
    for (let i = 0; i < this.lines.length; i++)
      this.lines[i].setPosition(Math.round(site.pieces[i].x), Math.round(site.pieces[i].y));
  }

  private show(state: BuildSite["state"]) {
    const { site } = this;
    const { tint, color } = LOOK[state];
    this.fence.setPosition(site.x, site.y).setTint(tint).setVisible(true);
    this.method.setPosition(site.x + site.slab.x, site.y + site.slab.y).setVisible(true);
    // A finished build keeps only its method's lines: the decoys go.
    for (let i = 0; i < this.lines.length; i++)
      this.lines[i].setVisible(state !== "built" || site.pieces[i].slot >= 0);
    if (state === "failed") this.word.setText(`ERROR: ${site.error}`);
    else
      this.word.setText(
        state === "built" ? "BUILD SUCCESSFUL" : "SHOVE IN THE 3 LINES THAT BELONG, IN ORDER",
      );
    this.word.setColor(color).setPosition(site.x + Math.round((SITE.w - this.word.width) / 2), site.y - 14);
  }
}
