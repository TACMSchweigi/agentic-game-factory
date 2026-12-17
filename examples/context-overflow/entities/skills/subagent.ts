import type Phaser from "phaser";
import { BURST_MS, spin, SPIN_PEAK } from "../../domain/spin";
import type { Run } from "../../domain/run";
import { MAX_RANK } from "../../domain/skills";
import type { Enemies } from "../enemies";

// Rank 5 and +1 PROJECTILE.
const DRONES = 6;
const ORBIT_RADIUS = 30;
// At SPIN_PEAK the orbit widens by this much, so the spun-up drones reach the ring of enemies around Hakui.
const ORBIT_WIDEN = 8;
const ORBIT_SPEED = 2.6;
// Half the drone's 8 px sprite: a drone hits what its body touches.
const DRONE_RADIUS = 4;
// At rest a drone hits at most once per HIT_MS (Higher tier shortens it); spun up, SPIN_PEAK times as often, for up to
// twice the damage (a rank 1 drone's 10 kills an NPE in one hit). Spun up, it also shoves every enemy within SHOVE px
// of its body away from Hakui at up to KNOCK px/s: the hit enemy dies, the ones beside it fly.
const HIT_MS = 400;
const KNOCK = 240;
const SHOVE = 14;
// Rank 5: every SPIRAL_EVERY-th burst spins up to SPIRAL_PEAK and eases the orbit out to SPIRAL_REACH times its
// resting radius (60 px) and back, sweeping the crowd that a normal burst's 38 px orbit never reaches.
const SPIRAL_EVERY = 2;
const SPIRAL_PEAK = 4;
const SPIRAL_REACH = 2;
// Context rot: a drone whose hit hallucinates misses, then hits and shoves nothing for OFF_MS, dimmed to OFF_ALPHA.
const OFF_MS = 3000;
const OFF_ALPHA = 0.35;

/**
 * Subagent: `power` drones orbiting Hakui; each hits an enemy it touches, then waits HIT_MS. When the rate limit runs
 * out they spin up for a burst (domain/spin.ts): faster, wider, harder hits that throw enemies away.
 */
export class Subagent {
  private readonly sprites: Phaser.GameObjects.Image[] = [];
  private readonly timers = new Float32Array(DRONES);
  // Ms each drone stays off after a hallucinated hit or a blocked pipeline.
  private readonly off = new Float32Array(DRONES);
  private angle = 0;
  private readonly hakui = { x: 0, y: 0 };
  // Rate limit still to wait before the next burst, ms; while a burst runs, `burst` counts its ms, else it is -1.
  private recharge = 0;
  private burst = -1;
  private bursts = 0;
  private peak = SPIN_PEAK;

  private readonly enemies: Enemies;
  private readonly run: Run;
  private readonly hit: (i: number, scale: number) => void;

  constructor(scene: Phaser.Scene, enemies: Enemies, run: Run, hit: (i: number, scale: number) => void) {
    this.enemies = enemies;
    this.run = run;
    this.hit = hit;
    for (let d = 0; d < DRONES; d++)
      this.sprites.push(scene.add.image(0, 0, "drone").setDepth(8).setVisible(false));
  }

  /** The rate limit still to wait before the next burst, ms; 0 while a burst runs. */
  get timer() {
    return this.recharge;
  }

  /** Turns every drone off for `ms`, dimmed as after a hallucinated hit. */
  rest(ms: number) {
    const drones = this.run.ranks.subagent ? this.run.power("subagent") : 0;
    for (let d = 0; d < drones; d++) {
      this.off[d] = ms;
      this.sprites[d].setAlpha(OFF_ALPHA);
    }
  }

  update(ms: number, x: number, y: number) {
    const { run } = this;
    const drones = run.ranks.subagent ? run.power("subagent") : 0;
    const factor = drones ? this.spin(ms) : 1;
    const boost = (factor - 1) / (this.peak - 1);
    const orbit = ORBIT_RADIUS * run.area;
    const radius =
      this.peak === SPIRAL_PEAK ? orbit * (1 + (SPIRAL_REACH - 1) * boost) : orbit + ORBIT_WIDEN * boost;
    this.hakui.x = x;
    this.hakui.y = y;
    this.angle = (this.angle + (ORBIT_SPEED * factor * ms) / 1000) % (Math.PI * 2);
    for (let d = 0; d < DRONES; d++) {
      const sprite = this.sprites[d];
      if (d >= drones) {
        if (sprite.visible) sprite.setVisible(false);
        continue;
      }
      const a = this.angle + (d * Math.PI * 2) / drones;
      sprite.setPosition(x + Math.cos(a) * radius, y + Math.sin(a) * radius).setVisible(true);
      this.strike(d, ms, factor, boost);
    }
  }

  /** Drone `d`'s turn: off after a hallucinated hit; else it shoves, and hits what it touches once its timer is up. */
  private strike(d: number, ms: number, factor: number, boost: number) {
    const sprite = this.sprites[d];
    if (this.off[d] > 0) {
      this.off[d] -= ms;
      if (this.off[d] <= 0) sprite.setAlpha(1);
      return;
    }
    if (boost > 0) this.enemies.shove(sprite.x, sprite.y, SHOVE, this.hakui, KNOCK * boost);
    this.timers[d] = Math.max(0, this.timers[d] - ms);
    if (this.timers[d] > 0) return;
    const target = this.enemies.touching(sprite.x, sprite.y, DRONE_RADIUS);
    if (target < 0) return;
    if (this.run.astray()) {
      this.off[d] = OFF_MS;
      sprite.setAlpha(OFF_ALPHA);
      return;
    }
    this.hit(target, 1 + boost);
    this.timers[d] = (HIT_MS * this.run.cooldownFactor) / factor;
  }

  /** Advances the burst cycle by `ms`; the drones' spin factor now. */
  private spin(ms: number) {
    if (this.burst < 0) {
      this.recharge = Math.max(0, this.recharge - ms);
      if (this.recharge > 0) return 1;
      this.burst = 0;
      const spiral = this.run.ranks.subagent === MAX_RANK && ++this.bursts % SPIRAL_EVERY === 0;
      this.peak = spiral ? SPIRAL_PEAK : SPIN_PEAK;
    }
    this.burst += ms;
    if (this.burst < BURST_MS) return spin(this.burst, this.peak);
    this.burst = -1;
    this.recharge = this.run.cooldown("subagent");
    return 1;
  }
}
