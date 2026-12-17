import type Phaser from "phaser";
import { BLAST_FRAMES, BLAST_RADIUS, FIELD_FRAMES } from "../../design/art";
import { densest, distance2, type Point } from "../../domain/cluster";
import type { Run } from "../../domain/run";
import { MAX_RANK } from "../../domain/skills";
import type { Enemies } from "../enemies";

const RANGE = 220;
const BLASTS = 3;
const BLAST_MS = 300;
// Rank 5: every FIELD_EVERY-th blast leaves a burning field of its own radius for FIELD_MS, burning each enemy inside
// for FIELD_DAMAGE of a blast every TICK_MS: 12 a tick at rank 5, enough to kill an NPE walking in.
const FIELD_EVERY = 3;
const FIELD_MS = 3000;
const TICK_MS = 300;
const FIELD_DAMAGE = 0.3;
const FLICKER_MS = 120;
const FADE_MS = 500;
const FIELDS = 3;

/** Bash: an explosion on the densest cluster in range, hitting every enemy within its radius. */
export class Bash {
  private readonly sprites: Phaser.GameObjects.Sprite[] = [];
  private readonly age = new Float32Array(BLASTS);
  private readonly frame = new Int8Array(BLASTS);
  private readonly from = { x: 0, y: 0 };
  private readonly target = { x: 0, y: 0 };
  // The points the second blast may aim at: the live enemies the first one spared.
  private readonly spared: Point[] = [];
  private next = 0;
  private sparedCount = 0;
  private blasts = 0;
  private readonly fields: Phaser.GameObjects.Image[] = [];
  private readonly fieldAge = new Float32Array(FIELDS);
  private readonly fieldTick = new Float32Array(FIELDS);
  private readonly fieldRadius = new Float32Array(FIELDS);
  private nextField = 0;

  private readonly enemies: Enemies;
  private readonly run: Run;
  private readonly hit: (i: number, scale: number) => void;

  constructor(scene: Phaser.Scene, enemies: Enemies, run: Run, hit: (i: number, scale: number) => void) {
    this.enemies = enemies;
    this.run = run;
    this.hit = hit;
    for (let b = 0; b < BLASTS; b++) {
      this.sprites.push(scene.add.sprite(0, 0, "blast", 0).setDepth(7).setVisible(false));
      this.age[b] = BLAST_MS;
    }
    for (let f = 0; f < FIELDS; f++) {
      this.fields.push(scene.add.image(0, 0, "field", 0).setDepth(3).setVisible(false));
      this.fieldAge[f] = FIELD_MS;
    }
  }

  /**
   * Blasts the densest cluster within range of x, y; false when it hit nothing, which keeps Bash ready: `points` is
   * this frame's, so Grep or Edit may have killed the whole cluster before Bash fires. With +1 PROJECTILE, a second
   * blast hits the densest cluster outside the first.
   */
  fire(x: number, y: number) {
    this.from.x = x;
    this.from.y = y;
    if (!this.blast(this.enemies.points, this.enemies.count)) return false;
    if (this.run.projectile) this.blast(this.spared, this.sparedCount);
    return true;
  }

  /** Blasts the densest cluster among the first `count` of `points`; false when it hit nothing. */
  private blast(points: readonly Point[], count: number) {
    const { enemies } = this;
    const radius = this.run.power("bash");
    const k = densest(points, count, this.from, RANGE, radius);
    if (k < 0) return false;
    const astray = this.run.astray();
    const centre = astray ? this.stray(this.from.x, this.from.y) : points[k];
    const r2 = radius * radius;
    let hits = 0;
    this.sparedCount = 0;
    for (let n = 0; n < enemies.count; n++) {
      const i = enemies.slot[n];
      if (!enemies.alive[i]) continue;
      if (distance2(enemies.points[n], centre) > r2) {
        this.spared[this.sparedCount++] = enemies.points[n];
        continue;
      }
      this.hit(i, 1);
      hits++;
    }
    // A hallucinated blast spends the rate limit even where it hit nothing.
    if (!hits && !astray) return false;
    this.show(centre.x, centre.y, radius);
    if (this.run.ranks.bash === MAX_RANK && ++this.blasts % FIELD_EVERY === 0)
      this.ignite(centre.x, centre.y, radius);
    return true;
  }

  /** A random point within RANGE of x, y: where a hallucinated blast lands. */
  private stray(x: number, y: number) {
    const { target } = this;
    this.run.stray(target);
    const distance = this.run.random() * RANGE;
    target.x = x + target.x * distance;
    target.y = y + target.y * distance;
    return target;
  }

  update(ms: number) {
    for (let b = 0; b < BLASTS; b++) {
      if (this.age[b] >= BLAST_MS) continue;
      this.age[b] += ms;
      const sprite = this.sprites[b];
      const frame = Math.floor((this.age[b] / BLAST_MS) * BLAST_FRAMES);
      if (frame >= BLAST_FRAMES) sprite.setVisible(false);
      else if (frame !== this.frame[b]) sprite.setFrame((this.frame[b] = frame));
    }
    for (let f = 0; f < FIELDS; f++) if (this.fieldAge[f] < FIELD_MS) this.burn(f, ms);
  }

  private show(x: number, y: number, radius: number) {
    const b = this.next;
    this.next = (b + 1) % BLASTS;
    this.age[b] = 0;
    this.frame[b] = 0;
    this.sprites[b]
      .setPosition(x, y)
      .setScale(radius / BLAST_RADIUS)
      .setFrame(0)
      .setVisible(true);
  }

  private ignite(x: number, y: number, radius: number) {
    const f = this.nextField;
    this.nextField = (f + 1) % FIELDS;
    this.fieldAge[f] = 0;
    this.fieldTick[f] = TICK_MS;
    this.fieldRadius[f] = radius;
    this.fields[f]
      .setPosition(x, y)
      .setScale(radius / BLAST_RADIUS)
      .setFrame(0)
      .setAlpha(1)
      .setVisible(true);
  }

  /** Ages field `f` by `ms`, burning every enemy inside it each TICK_MS. */
  private burn(f: number, ms: number) {
    const { enemies } = this;
    const sprite = this.fields[f];
    this.fieldAge[f] += ms;
    if (this.fieldAge[f] >= FIELD_MS) {
      sprite.setVisible(false);
      return;
    }
    const frame = Math.floor(this.fieldAge[f] / FLICKER_MS) % FIELD_FRAMES;
    sprite.setFrame(frame).setAlpha(Math.min(1, (FIELD_MS - this.fieldAge[f]) / FADE_MS));
    this.fieldTick[f] -= ms;
    if (this.fieldTick[f] > 0) return;
    this.fieldTick[f] += TICK_MS;
    const r2 = this.fieldRadius[f] ** 2;
    for (let n = 0; n < enemies.count; n++) {
      const i = enemies.slot[n];
      if (
        enemies.alive[i] &&
        (enemies.points[n].x - sprite.x) ** 2 + (enemies.points[n].y - sprite.y) ** 2 <= r2
      )
        this.hit(i, FIELD_DAMAGE);
    }
  }
}
