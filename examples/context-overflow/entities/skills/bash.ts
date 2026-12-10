import type Phaser from "phaser";
import { BLAST_FRAMES, BLAST_RADIUS } from "../../design/art";
import { densest, distance2 } from "../../domain/cluster";
import type { Run } from "../../domain/run";
import type { Enemies } from "../enemies";

const RANGE = 220;
const BLASTS = 3;
const BLAST_MS = 300;

/** Bash: an explosion on the densest cluster in range, hitting every enemy within its radius. */
export class Bash {
  private readonly sprites: Phaser.GameObjects.Sprite[] = [];
  private readonly age = new Float32Array(BLASTS);
  private readonly frame = new Int8Array(BLASTS);
  private readonly from = { x: 0, y: 0 };
  private next = 0;

  private readonly enemies: Enemies;
  private readonly run: Run;
  private readonly hit: (i: number) => void;

  constructor(scene: Phaser.Scene, enemies: Enemies, run: Run, hit: (i: number) => void) {
    this.enemies = enemies;
    this.run = run;
    this.hit = hit;
    for (let b = 0; b < BLASTS; b++) {
      this.sprites.push(scene.add.sprite(0, 0, "blast", 0).setDepth(7).setVisible(false));
      this.age[b] = BLAST_MS;
    }
  }

  /**
   * Blasts the densest cluster within range of x, y; false when it hit nothing, which keeps Bash ready: `points` is
   * this frame's, so Grep or Edit may have killed the whole cluster before Bash fires.
   */
  fire(x: number, y: number) {
    const { enemies } = this;
    const radius = this.run.power("bash");
    this.from.x = x;
    this.from.y = y;
    const k = densest(enemies.points, enemies.count, this.from, RANGE, radius);
    if (k < 0) return false;
    const centre = enemies.points[k];
    const r2 = radius * radius;
    let hits = 0;
    for (let n = 0; n < enemies.count; n++) {
      const i = enemies.slot[n];
      if (!enemies.alive[i] || distance2(enemies.points[n], centre) > r2) continue;
      this.hit(i);
      hits++;
    }
    if (!hits) return false;
    this.show(centre.x, centre.y, radius);
    return true;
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
}
