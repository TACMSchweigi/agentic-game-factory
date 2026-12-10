import type Phaser from "phaser";
import type { Run } from "../../domain/run";
import { ENEMY_RADIUS, type Enemies } from "../enemies";

const DRONES = 5;
const ORBIT_RADIUS = 30;
const ORBIT_SPEED = 2.6;
// Half the drone's 8 px sprite: a drone hits what its body touches.
const DRONE_RADIUS = 4;

/** Subagent: `power` drones orbiting Hakui; each hits an enemy it touches, then waits out its own rate limit. */
export class Subagent {
  private readonly sprites: Phaser.GameObjects.Image[] = [];
  private readonly timers = new Float32Array(DRONES);
  private angle = 0;

  private readonly enemies: Enemies;
  private readonly run: Run;
  private readonly hit: (i: number) => void;

  constructor(scene: Phaser.Scene, enemies: Enemies, run: Run, hit: (i: number) => void) {
    this.enemies = enemies;
    this.run = run;
    this.hit = hit;
    for (let d = 0; d < DRONES; d++)
      this.sprites.push(scene.add.image(0, 0, "drone").setDepth(8).setVisible(false));
  }

  /** Drone 0's rate limit still to wait, ms. */
  get timer() {
    return this.timers[0];
  }

  update(ms: number, x: number, y: number) {
    const { run } = this;
    const drones = run.ranks.subagent ? run.power("subagent") : 0;
    this.angle = (this.angle + (ORBIT_SPEED * ms) / 1000) % (Math.PI * 2);
    for (let d = 0; d < DRONES; d++) {
      const sprite = this.sprites[d];
      if (d >= drones) {
        if (sprite.visible) sprite.setVisible(false);
        continue;
      }
      const a = this.angle + (d * Math.PI * 2) / drones;
      sprite.setPosition(x + Math.cos(a) * ORBIT_RADIUS, y + Math.sin(a) * ORBIT_RADIUS).setVisible(true);
      this.timers[d] = Math.max(0, this.timers[d] - ms);
      if (this.timers[d] > 0) continue;
      const target = this.enemies.nearest(sprite.x, sprite.y, DRONE_RADIUS + ENEMY_RADIUS);
      if (target < 0) continue;
      this.hit(target);
      this.timers[d] = run.cooldown("subagent");
    }
  }
}
