import type Phaser from "phaser";
import { HEIGHT, WIDTH } from "../design/tokens";
import { ARTIFACT_IDS } from "../domain/artifacts";
import { type Blocks, CELL, CLEARING } from "../domain/blocks";
import { artifactCard, LEAVE_CARD } from "../domain/cards";
import type { Run } from "../domain/run";
import type { BuildSite } from "../domain/site";
import { SiteView } from "../entities/site";
import { PRACTICE } from "../systems/practice";
import { sfx } from "../systems/sound";
import { Choices } from "../ui/choices";
import type { UiLayer } from "../ui/layer";
import { Pointer } from "../ui/pointer";

// The clearing lies wholly outside the view when its centre is this far from Hakui along either axis; half a cell more
// because it snaps to the grid.
const OUT = {
  x: (WIDTH + CLEARING.w + CELL.w) / 2,
  y: (HEIGHT + CLEARING.h + CELL.h) / 2,
};
// "BUILD SUCCESSFUL" stands this long before the artifact's card covers it.
const CHEER_MS = 700;

/** The run's build site: opens it off-screen, points to it, and offers its artifact once it is built. */
export class Builds {
  private readonly run: Run;
  private readonly site: BuildSite;
  private readonly blocks: Blocks;
  private readonly view: SiteView;
  private readonly pointer: Pointer;
  private readonly panel: Choices;
  readonly artifact = ARTIFACT_IDS[Math.floor(Math.random() * ARTIFACT_IDS.length)];
  private cheer = CHEER_MS;
  private filled = 0;
  private settled = false;

  /** Create it after the level-up panel, so an Enter on this card that leads to a level-up does not pick there too. */
  constructor(
    scene: Phaser.Scene,
    layer: UiLayer,
    run: Run,
    world: { site: BuildSite; blocks: Blocks },
    onDone: () => void,
  ) {
    this.run = run;
    this.site = world.site;
    this.blocks = world.blocks;
    if (PRACTICE) run.ms = world.site.openAt;
    this.view = new SiteView(scene, world.site);
    this.pointer = new Pointer(scene, layer, "BUILD");
    this.panel = new Choices(
      scene,
      layer,
      (index) => {
        this.settled = true;
        if (index === 0) run.artifacts.take(this.artifact);
        this.panel.hide();
        onDone();
      },
      () => {},
    );
  }

  /** Runs the site for `ms` with Hakui at x, y; true when its artifact is due. */
  update(ms: number, x: number, y: number) {
    const { site, run } = this;
    if (site.state === "waiting") {
      if (run.ms < site.openAt) return false;
      this.open(x, y);
    }
    const before = site.state;
    if (site.stand(x, y, ms)) sfx.compact();
    site.tick(ms);
    this.sound(before);
    this.view.update(ms);
    if (site.state === "built") {
      this.pointer.hide();
      this.cheer -= ms;
    } else this.pointer.point(site.x + site.kind.w / 2 - x, site.y + site.kind.h / 2 - y, run.ms);
    return site.state === "built" && this.cheer <= 0 && !this.settled;
  }

  /** Shows the artifact's card; the run's state while it is open. */
  offer() {
    this.panel.show("BUILD SUCCESSFUL", "1 2, OR ARROWS AND ENTER", [
      artifactCard(this.run, this.artifact),
      LEAVE_CARD,
    ]);
    return "artifact" as const;
  }

  private open(x: number, y: number) {
    const angle = Math.random() * Math.PI * 2;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const distance = Math.min(OUT.x / Math.abs(cos), OUT.y / Math.abs(sin));
    this.blocks.clear(x + cos * distance, y + sin * distance);
    this.site.open(x + cos * distance, y + sin * distance);
    sfx.levelUp();
  }

  /** Plays a line snapping into its slot, and the build's end. */
  private sound(state: BuildSite["state"]) {
    const { filled } = this.site;
    if (filled > this.filled) {
      if (state === "failed") sfx.buildFailed();
      else if (state === "built") sfx.levelUp();
      else sfx.slot();
    }
    this.filled = filled;
  }
}
