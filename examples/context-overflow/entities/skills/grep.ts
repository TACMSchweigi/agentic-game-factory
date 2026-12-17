import type Phaser from "phaser";
import { TINT } from "../../design/tokens";
import { alongBeam } from "../../domain/geometry";
import type { Run } from "../../domain/run";
import { MAX_RANK } from "../../domain/skills";
import { ENEMIES } from "../../domain/enemies";
import { ENEMY_CAPACITY, type Enemies } from "../enemies";

const RANGE = 300;
const FADE_MS = 120;
const BEAMS = 8;
// Long enough after the first beam to read as a second shot, short enough that the two read as one attack.
const ECHO_MS = 150;

/** Grep: a beam from Hakui toward the nearest enemy, hitting the first `power` enemies along it. */
export class Grep {
  private readonly sprites: Phaser.GameObjects.Image[] = [];
  private readonly age = new Float32Array(BEAMS);
  private readonly from = { x: 0, y: 0 };
  private readonly dir = { x: 1, y: 0 };
  // Enemies the beam touches, as indices into enemies.points, and their distance along the beam.
  private readonly hits = new Int16Array(ENEMY_CAPACITY);
  private readonly along = new Float32Array(ENEMY_CAPACITY);
  // Pool slots this shot has hit: its second beam passes them by.
  private readonly struck = new Uint8Array(ENEMY_CAPACITY);
  private next = 0;
  // Ms until the echo fires; -1 while none is pending.
  private echo = -1;

  private readonly enemies: Enemies;
  private readonly run: Run;
  private readonly hit: (i: number) => void;

  constructor(scene: Phaser.Scene, enemies: Enemies, run: Run, hit: (i: number) => void) {
    this.enemies = enemies;
    this.run = run;
    this.hit = hit;
    for (let b = 0; b < BEAMS; b++) {
      this.sprites.push(
        scene.add
          .image(0, 0, "beam")
          .setOrigin(0, 0.5)
          .setScale(RANGE, 1)
          .setTint(TINT.hakuiLight)
          .setDepth(7)
          .setVisible(false),
      );
      this.age[b] = FADE_MS;
    }
  }

  /**
   * Fires at the nearest enemy in range and on screen; false when there is none. At rank 5
   * the shot fires again ECHO_MS later.
   */
  fire(x: number, y: number) {
    if (!this.shoot(x, y)) return false;
    if (this.run.ranks.grep === MAX_RANK) this.echo = ECHO_MS;
    return true;
  }

  /** Fades the beams and fires a pending echo from x, y, where Hakui is now. */
  update(ms: number, x: number, y: number) {
    if (this.echo >= 0) {
      this.echo -= ms;
      if (this.echo < 0 && this.run.ranks.grep) this.shoot(x, y);
    }
    for (let b = 0; b < BEAMS; b++) {
      if (this.age[b] >= FADE_MS) continue;
      this.age[b] += ms;
      const sprite = this.sprites[b];
      if (this.age[b] >= FADE_MS) sprite.setVisible(false);
      else sprite.setAlpha(1 - this.age[b] / FADE_MS);
    }
  }

  /** One beam, and with +1 PROJECTILE a second at the nearest enemy the first did not hit; false without a target. */
  private shoot(x: number, y: number) {
    this.struck.fill(0);
    if (!this.beam(x, y)) return false;
    if (this.run.projectile) this.beam(x, y);
    return true;
  }

  private beam(x: number, y: number) {
    const { enemies } = this;
    const target = enemies.nearest(x, y, RANGE, this.struck);
    if (target < 0) return false;
    const sprite = enemies.sprites[target];
    const length = Math.hypot(sprite.x - x, sprite.y - y);
    this.from.x = x;
    this.from.y = y;
    this.dir.x = length ? (sprite.x - x) / length : 1;
    this.dir.y = length ? (sprite.y - y) / length : 0;
    if (this.run.astray()) this.run.stray(this.dir);
    this.strike(this.collect());
    this.show(x, y);
    return true;
  }

  /** Fills `hits` and `along` with the live enemies the beam touches and may hit; their number. */
  private collect() {
    const { enemies } = this;
    const { area } = this.run;
    let found = 0;
    for (let k = 0; k < enemies.count; k++) {
      const i = enemies.slot[k];
      if (!enemies.alive[i] || this.struck[i]) continue;
      const t = alongBeam(
        enemies.points[k],
        this.from,
        this.dir,
        RANGE,
        (ENEMIES[enemies.kinds[i]].radius + 1) * area,
      );
      if (t < 0) continue;
      this.hits[found] = k;
      this.along[found++] = t;
    }
    return found;
  }

  /** Hits the `power` nearest of the `found` candidates along the beam, picking the nearest left each time. */
  private strike(found: number) {
    const pierce = Math.min(this.run.power("grep"), found);
    for (let n = 0; n < pierce; n++) {
      let best = 0;
      for (let c = 1; c < found; c++) if (this.along[c] < this.along[best]) best = c;
      this.along[best] = Infinity;
      const i = this.enemies.slot[this.hits[best]];
      this.struck[i] = 1;
      this.hit(i);
    }
  }

  private show(x: number, y: number) {
    const b = this.next;
    this.next = (b + 1) % BEAMS;
    this.age[b] = 0;
    this.sprites[b]
      .setPosition(x, y)
      .setRotation(Math.atan2(this.dir.y, this.dir.x))
      .setScale(RANGE, this.run.area)
      .setAlpha(1)
      .setVisible(true);
  }
}
