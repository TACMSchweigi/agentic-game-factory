import type Phaser from "phaser";
import { WAVE_RADIUS } from "../../design/art";
import { TINT } from "../../design/tokens";
import { ENEMIES } from "../../domain/enemies";
import { alongBeam } from "../../domain/geometry";
import type { Run } from "../../domain/run";
import { MAX_RANK } from "../../domain/skills";
import { ENEMY_CAPACITY, type Enemies } from "../enemies";
import { nearest } from "../targets";

// Grep's reach: the swipe's centre flies this far, and its blade WAVE_RADIUS further.
const RANGE = 300;
const TRAVEL = RANGE - WAVE_RADIUS;
const SPEED = 420;
// The swipe fades over its last px; one that has pierced its last enemy skips ahead to them.
const FADE = 50;
// A shot is at most 4 swipes, with its echo and +1 PROJECTILE, and flies 0.65 s; past this the oldest gives way.
const WAVES = 24;
const ECHO_MS = 150;
const KNOCK = 220;

type Wave = {
  readonly sprite: Phaser.GameObjects.Image;
  readonly at: { x: number; y: number };
  readonly dir: { x: number; y: number };
  // Where it was thrown: its hits push away from there.
  readonly from: { x: number; y: number };
  readonly struck: Uint8Array;
  /** Px still to fly; 0 for a free slot. */
  left: number;
  pierce: number;
};

/** SED: a crescent that flies at the nearest enemy and hits the first `power` enemies in its path, throwing them back. */
export class Sed {
  private readonly waves: Wave[] = [];
  // Pool slots on the shot's first path: its second swipe aims past them.
  private readonly path = new Uint8Array(ENEMY_CAPACITY);
  private next = 0;
  // Ms until the echo flies; -1 while none is pending.
  private echo = -1;

  private readonly enemies: Enemies;
  private readonly run: Run;
  private readonly hit: (i: number) => void;

  constructor(scene: Phaser.Scene, enemies: Enemies, run: Run, hit: (i: number) => void) {
    this.enemies = enemies;
    this.run = run;
    this.hit = hit;
    for (let w = 0; w < WAVES; w++)
      this.waves.push({
        sprite: scene.add.image(0, 0, "wave").setTint(TINT.hakuiLight).setDepth(7).setVisible(false),
        at: { x: 0, y: 0 },
        dir: { x: 1, y: 0 },
        from: { x: 0, y: 0 },
        struck: new Uint8Array(ENEMY_CAPACITY),
        left: 0,
        pierce: 0,
      });
  }

  /** Throws a swipe at the nearest enemy in range and on screen, at rank 5 again ECHO_MS later; false without one. */
  fire(x: number, y: number) {
    if (!this.shoot(x, y)) return false;
    if (this.run.ranks.sed === MAX_RANK) this.echo = ECHO_MS;
    return true;
  }

  /** Flies every swipe on and throws a pending echo from x, y, where Hakui is now. */
  update(ms: number, x: number, y: number) {
    if (this.echo >= 0) {
      this.echo -= ms;
      if (this.echo < 0 && this.run.ranks.sed) this.shoot(x, y);
    }
    for (let w = 0; w < WAVES; w++) if (this.waves[w].left > 0) this.fly(this.waves[w], ms);
  }

  private shoot(x: number, y: number) {
    this.path.fill(0);
    if (!this.launch(x, y)) return false;
    if (this.run.projectile) this.launch(x, y);
    return true;
  }

  private launch(x: number, y: number) {
    const target = nearest(this.enemies, x, y, RANGE, this.path);
    if (target < 0) return false;
    const { x: tx, y: ty } = this.enemies.sprites[target];
    const length = Math.hypot(tx - x, ty - y);
    const wave = this.waves[this.next];
    this.next = (this.next + 1) % WAVES;
    wave.at.x = wave.from.x = x;
    wave.at.y = wave.from.y = y;
    wave.dir.x = length ? (tx - x) / length : 1;
    wave.dir.y = length ? (ty - y) / length : 0;
    if (this.run.astray()) this.run.stray(wave.dir);
    wave.left = TRAVEL;
    wave.pierce = this.run.power("sed");
    wave.struck.fill(0);
    wave.sprite
      .setPosition(x, y)
      .setRotation(Math.atan2(wave.dir.y, wave.dir.x))
      .setScale(this.run.area)
      .setAlpha(1)
      .setVisible(true);
    const { enemies } = this;
    for (let k = 0; k < enemies.count; k++) if (this.meets(wave, k, TRAVEL)) this.path[enemies.slot[k]] = 1;
    return true;
  }

  /** Whether the blade touches the enemy at `enemies.points[k]` on its next `step` px; its back half cuts nothing. */
  private meets({ at, dir }: Wave, k: number, step: number) {
    const { points, kinds, slot } = this.enemies;
    const p = points[k];
    if ((p.x - at.x) * dir.x + (p.y - at.y) * dir.y < 0) return false;
    const reach = WAVE_RADIUS * this.run.area + ENEMIES[kinds[slot[k]]].radius;
    return alongBeam(p, at, dir, step, reach) >= 0;
  }

  private fly(wave: Wave, ms: number) {
    const { enemies } = this;
    const { sprite, at, dir, from, struck } = wave;
    const step = Math.min(wave.left, (SPEED * ms) / 1000);
    for (let k = 0; k < enemies.count && wave.pierce > 0; k++) {
      const i = enemies.slot[k];
      if (!enemies.alive[i] || struck[i] || !this.meets(wave, k, step)) continue;
      struck[i] = 1;
      wave.pierce--;
      this.hit(i);
      enemies.knock(i, from.x, from.y, KNOCK);
    }
    at.x += dir.x * step;
    at.y += dir.y * step;
    wave.left -= step;
    if (wave.pierce === 0) wave.left = Math.min(wave.left, FADE);
    sprite
      .setPosition(at.x, at.y)
      .setAlpha(Math.min(1, wave.left / FADE))
      .setVisible(wave.left > 0);
  }
}
