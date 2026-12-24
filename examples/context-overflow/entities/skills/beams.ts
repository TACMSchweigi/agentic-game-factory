import type Phaser from "phaser";
import { ENEMIES } from "../../domain/enemies";
import { alongBeam } from "../../domain/geometry";
import type { Run } from "../../domain/run";
import type { SkillId } from "../../domain/skills";
import { ENEMY_CAPACITY, type Enemies } from "../enemies";
import { nearest } from "../targets";

const RANGE = 300;
const FADE_MS = 120;
const BEAMS = 8;

/** Skill `id`'s beams: each goes to the nearest enemy and hits the first `power` enemies along it. */
export class Beams {
  /** Pool slots this shot has hit: its later beams pass them by. */
  readonly struck = new Uint8Array(ENEMY_CAPACITY);
  private readonly sprites: Phaser.GameObjects.Image[] = [];
  private readonly age = new Float32Array(BEAMS).fill(FADE_MS);
  private readonly from = { x: 0, y: 0 };
  private readonly dir = { x: 1, y: 0 };
  // Enemies the beam touches, as indices into enemies.points, and their distance along the beam.
  private readonly hits = new Int16Array(ENEMY_CAPACITY);
  private readonly along = new Float32Array(ENEMY_CAPACITY);
  private next = 0;

  private readonly enemies: Enemies;
  private readonly run: Run;
  private readonly id: SkillId;
  private readonly hit: (k: number) => void;

  /** `hit` gets each enemy's index into `enemies.points`. */
  constructor(
    scene: Phaser.Scene,
    enemies: Enemies,
    run: Run,
    { id, tint }: { id: SkillId; tint: number },
    hit: (k: number) => void,
  ) {
    this.enemies = enemies;
    this.run = run;
    this.id = id;
    this.hit = hit;
    for (let b = 0; b < BEAMS; b++)
      this.sprites.push(
        scene.add
          .image(0, 0, "beam")
          .setOrigin(0, 0.5)
          .setScale(RANGE, 1)
          .setTint(tint)
          .setDepth(7)
          .setVisible(false),
      );
  }

  update(ms: number) {
    for (let b = 0; b < BEAMS; b++) {
      if (this.age[b] >= FADE_MS) continue;
      this.age[b] += ms;
      const sprite = this.sprites[b];
      if (this.age[b] >= FADE_MS) sprite.setVisible(false);
      else sprite.setAlpha(1 - this.age[b] / FADE_MS);
    }
  }

  /** One beam from x, y at the nearest enemy in range and on screen that is not `struck`; false without one. */
  fire(x: number, y: number) {
    const { enemies } = this;
    const target = nearest(enemies, x, y, RANGE, this.struck);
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
    const pierce = Math.min(this.run.power(this.id), found);
    for (let n = 0; n < pierce; n++) {
      let best = 0;
      for (let c = 1; c < found; c++) if (this.along[c] < this.along[best]) best = c;
      this.along[best] = Infinity;
      const k = this.hits[best];
      this.struck[this.enemies.slot[k]] = 1;
      this.hit(k);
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
