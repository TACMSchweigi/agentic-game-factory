import type Phaser from "phaser";
import { HEIGHT, WIDTH } from "../design/tokens";
import { ARTIFACT_IDS, type ArtifactId } from "../domain/artifacts";
import { type Blocks, CELL, CLEARING } from "../domain/blocks";
import { artifactCard, LEAVE_CARD } from "../domain/cards";
import { BLOCK_MS, BURST, logStep, rollPunishment } from "../domain/punishments";
import { draw } from "../domain/random";
import type { Run } from "../domain/run";
import { BuildSite } from "../domain/site";
import { WILD } from "../domain/site-layout";
import type { Enemies } from "../entities/enemies";
import { SiteView } from "../entities/site";
import type { Skills } from "../entities/skills";
import { PRACTICE, PRACTICE_ENEMY } from "../systems/practice";
import { sfx } from "../systems/sound";
import { Choices } from "../ui/choices";
import type { UiLayer } from "../ui/layer";
import { Pointer } from "../ui/pointer";

// The clearing lies wholly outside the view when its centre is this far from Hakui along either axis.
const AWAY = { x: (WIDTH + CLEARING.w) / 2, y: (HEIGHT + CLEARING.h) / 2 };
// A site opens half a cell further out, because its clearing snaps to the grid.
const OUT = { x: AWAY.x + CELL.w / 2, y: AWAY.y + CELL.h / 2 };
// "BUILD SUCCESSFUL" stands this long before the artifacts' cards cover it.
const CHEER_MS = 700;

/** The scene's parts a build works on; `site` is the one site there is now. */
type World = {
  site: BuildSite;
  readonly blocks: Blocks;
  readonly enemies: Enemies;
  readonly skills: Skills;
};

/**
 * The run's build sites, first the mild one, then the wild one in its place: opens each off-screen, points to it, and
 * offers its artifacts once it is built.
 */
export class Builds {
  private readonly scene: Phaser.Scene;
  private readonly run: Run;
  private readonly world: World;
  readonly wild = new BuildSite(Math.random, WILD);
  private view: SiteView;
  private readonly pointer: Pointer;
  private readonly panel: Choices;
  /** The order in which builds offer new artifacts; an owned one is skipped. */
  readonly order: ArtifactId[] = [];
  private offered: readonly ArtifactId[] = [];
  /** Rolls a failed wild build's punishment. */
  random = Math.random;
  private cheer = CHEER_MS;
  private filled = 0;
  private settled = false;

  /** Create it after the level-up panel, so an Enter on this card that leads to a level-up does not pick there too. */
  constructor(scene: Phaser.Scene, layer: UiLayer, run: Run, world: World, onDone: () => void) {
    this.scene = scene;
    this.run = run;
    this.world = world;
    draw([...ARTIFACT_IDS], this.order, ARTIFACT_IDS.length, Math.random);
    if (PRACTICE === "wild") {
      world.site = this.wild;
      run.artifacts.take(this.order[0]);
    }
    if (PRACTICE && !PRACTICE_ENEMY) run.ms = world.site.openAt;
    this.view = new SiteView(scene, world.site);
    this.pointer = new Pointer(scene, layer, "BUILD");
    this.panel = new Choices(
      scene,
      layer,
      (index) => {
        this.settled = true;
        if (index < this.offered.length) run.artifacts.take(this.offered[index]);
        this.panel.hide();
        onDone();
      },
      () => {},
    );
  }

  /** Runs the site for `ms` with Hakui at x, y; true when its artifacts are due. */
  update(ms: number, x: number, y: number) {
    const { run } = this;
    if (this.wildDue(x, y)) this.goWild();
    const { site } = this.world;
    if (site.state === "waiting") {
      if (PRACTICE_ENEMY || run.ms < site.openAt) return false;
      this.open(x, y);
    }
    const before = site.state;
    if (site.stand(x, y, ms)) sfx.compact();
    site.tick(ms);
    if (site.filled > this.filled) this.snapped(before);
    this.filled = site.filled;
    this.view.update(ms, y);
    if (site.state === "built") {
      this.pointer.hide();
      this.cheer -= ms;
    } else this.pointer.point(site.x + site.kind.w / 2 - x, site.y + site.kind.h / 2 - y, run.ms);
    return site.state === "built" && this.cheer <= 0 && !this.settled;
  }

  /** Shows the cards: the owned artifact going wild, a new one, and none; the run's state while they are open. */
  offer() {
    const { run } = this;
    const { owned } = run.artifacts;
    this.offered = [...owned, this.order.find((id) => !owned.includes(id))!];
    const keys = this.offered.map((_, i) => `${i + 1} `).join("");
    this.panel.show("BUILD SUCCESSFUL", `${keys}${this.offered.length + 1}, OR ARROWS AND ENTER`, [
      ...this.offered.map((id) => artifactCard(run, id)),
      LEAVE_CARD,
    ]);
    return "artifact" as const;
  }

  /** The wild site's time has come, and the mild one with its clearing is off-screen and has no artifact left to give. */
  private wildDue(x: number, y: number) {
    const { site } = this.world;
    if (site === this.wild || this.run.ms < this.wild.openAt) return false;
    if (site.state === "waiting") return true;
    if (site.state === "built" && !this.settled) return false;
    const dx = Math.abs(site.x + site.kind.w / 2 - x);
    const dy = Math.abs(site.y + site.kind.h / 2 - y);
    return dx >= AWAY.x || dy >= AWAY.y;
  }

  private goWild() {
    this.world.site = this.wild;
    this.view.destroy();
    this.view = new SiteView(this.scene, this.wild);
    this.cheer = CHEER_MS;
    this.filled = 0;
    this.settled = false;
  }

  private open(x: number, y: number) {
    const { blocks, site } = this.world;
    const angle = Math.random() * Math.PI * 2;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const distance = Math.min(OUT.x / Math.abs(cos), OUT.y / Math.abs(sin));
    blocks.clear(x + cos * distance, y + sin * distance);
    site.open(x + cos * distance, y + sin * distance);
    sfx.levelUp();
  }

  /** A line snapped into its slot; with the last one the build ended in `state`. */
  private snapped(state: BuildSite["state"]) {
    if (state === "built") {
      this.run.log = 0;
      sfx.levelUp();
    } else if (state === "failed") {
      if (this.world.site === this.wild) this.punish();
      sfx.buildFailed();
    } else sfx.slot();
  }

  /** Punishes a failed wild build, and names the punishment under its error. */
  private punish() {
    const { run, wild } = this;
    const { enemies, skills } = this.world;
    const punishment = rollPunishment(run, this.random);
    if (punishment === "log") {
      const k = logStep(run);
      run.log += k;
      wild.error += `\nBUILD LOG: +${k}K CONTEXT UNTIL A BUILD SUCCEEDS`;
    } else if (punishment === "block") {
      skills.block(BLOCK_MS);
      wild.error += `\nPIPELINE BLOCKED: NO SKILLS FOR ${BLOCK_MS / 1000} S`;
    } else {
      for (const { line, slot, x, y, w, h } of wild.pieces)
        if (slot >= 0 && line !== slot)
          BURST.forEach((kind, i) => enemies.spawn(kind, x + (w * (i + 0.5)) / BURST.length, y + h / 2));
      wild.error += "\nEVERY WRONG LINE THROWS EXCEPTIONS";
    }
  }
}
