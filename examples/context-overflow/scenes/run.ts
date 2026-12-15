import Phaser from "phaser";
import { bake } from "../design/art";
import { HEIGHT, WIDTH, ZOOM } from "../design/tokens";
import { Blocks } from "../domain/blocks";
import { Director } from "../domain/director";
import { type DropKind, hotfixHeal, rollRelease } from "../domain/drops";
import { gcPaused } from "../domain/gc";
import { ENEMIES, type EnemyKind, spawnKind } from "../domain/enemies";
import { Run, STUN } from "../domain/run";
import { BuildSite } from "../domain/site";
import { Bullets } from "../entities/bullets";
import { Drops } from "../entities/drops";
import { Enemies } from "../entities/enemies";
import { SystemExit } from "../entities/exit";
import { Floor } from "../entities/floor";
import { Hakui } from "../entities/hakui";
import { DamageNumbers } from "../entities/numbers";
import { Skills } from "../entities/skills";
import { Tokens } from "../entities/tokens";
import { onKey, Steering } from "../systems/keys";
import { PRACTICE } from "../systems/practice";
import { loadSave } from "../systems/save";
import { sfx, toggleMute } from "../systems/sound";
import { GcBanner } from "../ui/gc";
import { Hud } from "../ui/hud";
import { HurtFlash } from "../ui/hurt";
import { UiLayer } from "../ui/layer";
import { pausedText } from "../ui/paused";
import { ReleasePanel } from "../ui/release";
import { Between } from "./between";
import { Builds } from "./builds";
import { Picks } from "./picks";

export type RunState =
  "running" | "levelup" | "compact" | "release" | "artifact" | "paused" | "crashed" | "rules";

// A frame longer than this, after a stall or a hidden tab, plays as this long, so nothing jumps through a swarm.
const MAX_FRAME_MS = 50;
// Enemies arrive this far outside the view's edge, and leave the pool once this far from Hakui.
const SPAWN_MARGIN = 16;
const CULL_DISTANCE = Math.hypot(WIDTH, HEIGHT);
// Hakui's body for contact, art px.
const HAKUI_RADIUS = 5;
// A swarm comes in from one direction, spread over this many art px.
const SWARM_SPREAD = 60;

/** One run: Hakui on the endless floor, the run's rules in `run`, the screen's state in `state`. */
export class RunScene extends Phaser.Scene {
  state: RunState = "running";
  run!: Run;
  blocks!: Blocks;
  site!: BuildSite;
  builds!: Builds;
  hakui!: Hakui;
  enemies!: Enemies;
  tokens!: Tokens;
  drops!: Drops;
  release!: ReleasePanel;
  between!: Between;
  private exit!: SystemExit;
  private skills!: Skills;
  private numbers!: DamageNumbers;
  bullets!: Bullets;
  private hurtFlash!: HurtFlash;
  private hud!: Hud;
  private picks!: Picks;
  private gcBanner!: GcBanner;
  private director!: Director;
  private readonly due = { singles: 0, swarm: 0 };
  private floor!: Floor;
  private steering!: Steering;
  private paused!: Phaser.GameObjects.Text;
  // Hakui's last move direction: Edit swipes this way.
  private faceX = 1;
  private faceY = 0;

  constructor() {
    super("run");
  }

  create() {
    bake(this);
    this.state = "running";
    [this.faceX, this.faceY] = [1, 0];
    this.run = new Run(loadSave().rules);
    this.director = new Director();
    const layer = new UiLayer(this);
    this.blocks = new Blocks(Math.floor(Math.random() * 2 ** 32));
    this.site = new BuildSite(Math.random);
    this.floor = new Floor(this, this.blocks);
    this.tokens = new Tokens(this);
    this.drops = new Drops(this);
    this.numbers = new DamageNumbers(this);
    this.bullets = new Bullets(this);
    this.enemies = new Enemies(
      this,
      this.blocks,
      (x, y, tokens) => {
        this.run.kill();
        this.tokens.drop(x, y, tokens);
        this.drops.roll(x, y, this.run.ms);
      },
      (x, y, amount, crit) => this.numbers.show(x, y, amount, crit),
      (x, y, shot) => this.bullets.fire(x, y, this.hakui.x, this.hakui.y, shot),
    );
    this.hakui = new Hakui(this, this.blocks, this.site);
    this.exit = new SystemExit(this);
    this.skills = new Skills(this, this.enemies, this.run);
    this.hurtFlash = new HurtFlash(this, layer);
    this.hud = new Hud(this, layer);
    this.picks = new Picks(this, layer, this.run, (state) => (this.state = state));
    this.builds = new Builds(this, layer, this.run, this, () => this.resume());
    this.between = new Between(this, layer, (state) => (this.state = state));
    this.gcBanner = new GcBanner(this, layer);
    // After the level-up panel: an Enter that closes the chest and opens a level-up reaches the level-up's key
    // handler first, while it is still hidden, so it does not pick a card too.
    this.release = new ReleasePanel(
      this,
      layer,
      () => {
        const id = this.run.offer(Math.random, true)[0];
        this.run.grant(id);
        return id;
      },
      () => this.closeRelease(),
    );
    this.paused = pausedText(this, layer);
    this.cameras.main.setZoom(ZOOM).startFollow(this.hakui.sprite, true);
    this.steering = new Steering(this);
    onKey(this, "keydown-ESC", () => this.togglePause());
    onKey(this, "keydown-M", toggleMute);
  }

  update(time: number, delta: number) {
    // First, so the HUD also shows the crash's 0 HP and a pick made while the world stands still.
    this.hud.update(this.run, this.skills.cooldownLeft);
    this.hakui.health(this.run.hp / this.run.maxHp);
    this.hurtFlash.update(Math.min(delta, MAX_FRAME_MS));
    this.release.update(Math.min(delta, MAX_FRAME_MS));
    if (this.state !== "running") return this.standStill();
    const ms = Math.min(delta, MAX_FRAME_MS);
    const { run, hakui, enemies } = this;
    run.tick(ms);
    this.walk(time, ms);
    if (!PRACTICE) this.spawnDue(ms);
    const world = this.gc(ms);
    enemies.update(world, hakui.x, hakui.y);
    // System.exit runs on the run clock `ms`, not the enemies' `world`: a GC pause does not stop it.
    if (this.exit.update(ms, run.seconds, hakui.x, hakui.y, HAKUI_RADIUS)) {
      run.exit();
      this.showHurt();
    }
    this.skills.update(ms, hakui.x, hakui.y, this.faceX, this.faceY);
    const collected = this.tokens.update(ms, hakui.x, hakui.y, run.pickup);
    const item = this.drops.update(ms, time, hakui.x, hakui.y, run.pickup);
    this.numbers.update(ms);
    this.contact(this.bullets.update(world, hakui.x, hakui.y, HAKUI_RADIUS));
    hakui.showHurt(run.ms);
    if (run.crashed) return this.crash();
    if (item) this.pickUp(item);
    // A chest opened this frame shows first; its level-ups wait for it to close.
    if (collected) sfx.pickup();
    if (collected && run.collect(collected) && this.state === "running") this.picks.offer();
    // Last, so a chest or a level-up of this frame shows first: the artifact waits until the world runs again.
    if (this.builds.update(ms, hakui.x, hakui.y) && this.state === "running")
      this.state = this.builds.offer();
    enemies.cull(hakui.x, hakui.y, CULL_DISTANCE);
    this.drops.cull(hakui.x, hakui.y, CULL_DISTANCE);
    this.floor.follow(hakui.x, hakui.y);
  }

  /** A frame of a panel, the pause or the crash screen: the world stands, the HUD explains what the mouse is on. */
  private standStill() {
    // A crash keeps the fatal hit's red; a panel or the pause shows Hakui steady, not frozen mid-blink.
    if (this.state !== "crashed") this.hakui.showHurt(Infinity);
    this.gcBanner.update(false, 0);
    const pointer = this.input.activePointer;
    const x = pointer.x / ZOOM;
    const y = pointer.y / ZOOM;
    if (this.state === "paused") this.hud.hover(this.run, x, y);
    else if (this.state === "release") this.hud.hover(this.run, x, y, this.release.at(x, y));
  }

  /** The ms the enemies and their shots move this frame: 0 in a GC pause, which never stops Hakui. */
  private gc(ms: number) {
    const paused = gcPaused(this.run.ms);
    if (paused && !gcPaused(this.run.ms - ms)) sfx.gc();
    this.gcBanner.update(paused, this.run.ms);
    return paused ? 0 : ms;
  }

  /** Hurts Hakui by the hardest of a shot's damage `shot` and the strongest touching enemy's. */
  private contact(shot: number) {
    const { run, hakui, enemies } = this;
    const hit = enemies.strongest(hakui.x, hakui.y, HAKUI_RADIUS);
    const stats = hit < 0 ? undefined : ENEMIES[enemies.kinds[hit]];
    const damage = Math.max(shot, stats?.damage ?? 0);
    if (!damage || !run.hurt(damage)) return;
    this.showHurt();
    if (!stats?.stuns) return;
    hakui.knock(enemies.sprites[hit].x, enemies.sprites[hit].y, STUN.knock);
    run.stun();
  }

  private showHurt() {
    sfx.hurt();
    this.hakui.hurt(this.run.ms, this.run.invulnerableLeft);
    this.hurtFlash.show();
  }

  private walk(time: number, ms: number) {
    if (this.run.stunned) return this.hakui.move(0, 0, 0, time, ms);
    const { dx, dy } = this.steering;
    if (dx || dy) {
      this.faceX = dx;
      this.faceY = dy;
    }
    this.hakui.move(dx, dy, (this.run.speed * ms) / 1000, time, ms);
  }

  private spawnDue(ms: number) {
    const { singles, swarm } = this.director.tick(ms, this.run.seconds, this.due);
    for (let i = 0; i < singles; i++) {
      const kind = spawnKind(this.run.seconds, Math.random());
      const at = Math.random() * Math.PI * 2;
      this.spawnAt(kind, at, 0);
      if (Math.random() < (ENEMIES[kind].pair ?? 0)) this.spawnAt(kind, at, SWARM_SPREAD);
    }
    const angle = Math.random() * Math.PI * 2;
    for (let i = 0; i < swarm; i++) this.spawnAt("npe", angle, SWARM_SPREAD);
  }

  /**
   * Spawns where a ray from Hakui at `angle` leaves the view, SPAWN_MARGIN outside it. A swarm's `spread` goes along
   * that edge, so none of it lands on screen. A spot on a block moves on outward: pushed out, it could enter the view.
   */
  private spawnAt(kind: EnemyKind, angle: number, spread: number) {
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const toSide = (WIDTH / 2 + SPAWN_MARGIN) / Math.abs(cos);
    const toTop = (HEIGHT / 2 + SPAWN_MARGIN) / Math.abs(sin);
    const side = (Math.random() - 0.5) * spread;
    const edge = Math.min(toSide, toTop);
    let x = this.hakui.x + cos * edge + (toSide <= toTop ? 0 : side);
    let y = this.hakui.y + sin * edge + (toSide <= toTop ? side : 0);
    while (this.blocks.covers(x, y)) {
      x += cos * SPAWN_MARGIN;
      y += sin * SPAWN_MARGIN;
    }
    this.enemies.spawn(kind, x, y);
  }

  private pickUp(item: DropKind) {
    const { run, hakui } = this;
    if (item === "hotfix") run.heal(hotfixHeal(run.maxHp, Math.random));
    else if (item === "pull") this.tokens.pullAll();
    else if (item === "kill") {
      this.cameras.main.flash(200, 255, 255, 255);
      this.enemies.killInView(hakui.x, hakui.y, WIDTH / 2, HEIGHT / 2);
    } else {
      this.state = "release";
      this.release.show(rollRelease(Math.random));
    }
  }

  private closeRelease() {
    this.release.hide();
    this.hud.hideTooltip();
    this.resume();
  }

  /** Back to the run, or to the level-ups earned while a chest or an artifact's card was open. */
  private resume() {
    if (this.run.pending > 0) this.picks.offer();
    else this.state = "running";
  }

  private crash() {
    this.state = "crashed";
    this.between.crash(this.run);
  }

  private togglePause() {
    if (this.state !== "running" && this.state !== "paused") return;
    this.state = this.state === "running" ? "paused" : "running";
    this.paused.setVisible(this.state === "paused");
    if (this.state === "running") this.hud.hideTooltip();
  }
}
