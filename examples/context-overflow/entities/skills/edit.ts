import type Phaser from "phaser";
import { ARC_RADIUS } from "../../design/art";
import { inSector } from "../../domain/geometry";
import type { Run } from "../../domain/run";
import { ENEMY_RADIUS, type Enemies } from "../enemies";

const FADE_MS = 150;
// A melee swipe that leaves enemies on Hakui reads as weak: it throws everything in its arc back about 24 px, out to
// SHOVE px past the blade, so the crowd behind a kill flies back too (an NPE dies from any hit, so a push on the hit
// enemy alone would never show).
const KNOCK = 220;
const SHOVE = 20;
const TEXTURES = ["arc-1", "arc-2", "arc-3", "arc-4", "arc-5"];

/** Edit: a swipe in the facing direction, hitting every enemy inside its arc. */
export class Edit {
  private readonly sprite: Phaser.GameObjects.Image;
  private readonly centre = { x: 0, y: 0 };
  private readonly facing = { x: 1, y: 0 };
  private age = FADE_MS;

  private readonly enemies: Enemies;
  private readonly run: Run;
  private readonly hit: (i: number) => void;

  constructor(scene: Phaser.Scene, enemies: Enemies, run: Run, hit: (i: number) => void) {
    this.enemies = enemies;
    this.run = run;
    this.hit = hit;
    this.sprite = scene.add.image(0, 0, TEXTURES[0]).setDepth(7).setVisible(false);
  }

  /** Swipes toward faceX, faceY; always fires. */
  fire(x: number, y: number, faceX: number, faceY: number) {
    const { enemies, run } = this;
    const length = Math.hypot(faceX, faceY);
    this.centre.x = x;
    this.centre.y = y;
    this.facing.x = length ? faceX / length : 1;
    this.facing.y = length ? faceY / length : 0;
    const arc = run.power("edit");
    for (let k = 0; k < enemies.count; k++) {
      const i = enemies.slot[k];
      const point = enemies.points[k];
      if (
        !enemies.alive[i] ||
        !inSector(point, this.centre, this.facing, ARC_RADIUS + ENEMY_RADIUS + SHOVE, arc)
      )
        continue;
      if (inSector(point, this.centre, this.facing, ARC_RADIUS + ENEMY_RADIUS, arc)) this.hit(i);
      enemies.knock(i, x, y, KNOCK);
    }
    this.age = 0;
    this.sprite
      .setTexture(TEXTURES[run.ranks.edit - 1])
      .setPosition(x, y)
      .setRotation(Math.atan2(this.facing.y, this.facing.x))
      .setAlpha(1)
      .setVisible(true);
    return true;
  }

  /** Fades the swipe, which stays centred on Hakui. */
  update(ms: number, x: number, y: number) {
    if (this.age >= FADE_MS) return;
    this.age += ms;
    if (this.age >= FADE_MS) this.sprite.setVisible(false);
    else this.sprite.setPosition(x, y).setAlpha(1 - this.age / FADE_MS);
  }
}
