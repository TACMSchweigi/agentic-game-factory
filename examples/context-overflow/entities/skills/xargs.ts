import type Phaser from "phaser";
import { TINT } from "../../design/tokens";
import { distance2 } from "../../domain/cluster";
import type { Run } from "../../domain/run";
import { MAX_RANK } from "../../domain/skills";
import { ENEMY_CAPACITY, type Enemies } from "../enemies";
import { Beams } from "./beams";
import { Blasts } from "./blasts";

// About a third of Bash's 66 px at rank 5: it reaches the neighbours of the enemy hit, not the swarm.
const RADIUS = 24;
// Only the drawing gives way past this many: in a dense swarm a chain sets off more blasts than the eye can tell apart.
const BLASTS = 64;

/**
 * XARGS: a beam at the nearest enemy that sets off a small blast on each of the first `power` enemies along it. A shot
 * hits an enemy once at most, so blasts that overlap in a swarm do not add up.
 */
export class Xargs {
  private readonly beams: Beams;
  private readonly blasts: Blasts;
  // Where this shot's blasts go off, as indices into enemies.points.
  private readonly centres = new Int16Array(ENEMY_CAPACITY);
  private count = 0;

  private readonly enemies: Enemies;
  private readonly run: Run;
  private readonly hit: (i: number) => void;

  constructor(scene: Phaser.Scene, enemies: Enemies, run: Run, hit: (i: number) => void) {
    this.enemies = enemies;
    this.run = run;
    this.hit = hit;
    this.blasts = new Blasts(scene, BLASTS);
    this.beams = new Beams(scene, enemies, run, { id: "xargs", tint: TINT.spark }, (k) => {
      hit(enemies.slot[k]);
      this.centres[this.count++] = k;
    });
  }

  /** Fires at the nearest enemy, with +1 PROJECTILE again at the nearest one that shot spared; false without a target. */
  fire(x: number, y: number) {
    this.beams.struck.fill(0);
    if (!this.shoot(x, y)) return false;
    if (this.run.projectile) this.shoot(x, y);
    return true;
  }

  update(ms: number) {
    this.beams.update(ms);
    this.blasts.update(ms);
  }

  private shoot(x: number, y: number) {
    this.count = 0;
    if (!this.beams.fire(x, y)) return false;
    const direct = this.count;
    const chains = this.run.ranks.xargs === MAX_RANK;
    // Kills join `centres` as they happen. Theirs set off nothing, or one shot would run through a whole swarm.
    for (let c = 0; c < this.count; c++) this.blast(this.centres[c], chains && c < direct);
    return true;
  }

  /** Hits every enemy around `enemies.points[at]` that this shot has spared; with `chains`, each it kills blasts next. */
  private blast(at: number, chains: boolean) {
    const { enemies } = this;
    const { struck } = this.beams;
    const radius = RADIUS * this.run.area;
    const centre = enemies.points[at];
    this.blasts.show(centre.x, centre.y, radius);
    for (let k = 0; k < enemies.count; k++) {
      const i = enemies.slot[k];
      if (!enemies.alive[i] || struck[i] || distance2(enemies.points[k], centre) > radius * radius) continue;
      struck[i] = 1;
      this.hit(i);
      if (chains && !enemies.alive[i]) this.centres[this.count++] = k;
    }
  }
}
