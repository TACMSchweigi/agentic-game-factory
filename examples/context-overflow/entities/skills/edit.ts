import type Phaser from "phaser";
import { ARC_RADIUS } from "../../design/art";
import { inSector } from "../../domain/geometry";
import type { Run } from "../../domain/run";
import { MAX_RANK } from "../../domain/skills";
import { ENEMIES } from "../../domain/enemies";
import type { Enemies } from "../enemies";

const FADE_MS = 150;
// A melee swipe that leaves enemies on Hakui reads as weak: it throws everything in its arc back about 24 px, out to
// SHOVE px past the blade, so the crowd behind a kill flies back too (an NPE dies from any hit, so a push on the hit
// enemy alone would never show).
const KNOCK = 220;
const SHOVE = 20;
const TEXTURES = ["arc-1", "arc-2", "arc-3", "arc-4", "arc-5"];
// Rank 5: every ALL_WAYS_EVERY-th swipe cuts the full circle, its blade WIDE times as long, so the rare swipe also
// clears the ring of enemies just out of a normal swipe's reach.
const ALL_WAYS_EVERY = 3;
const WIDE = 1.3;
const WAYS = 4;

/** Edit: a swipe in the facing direction, hitting every enemy inside its arc. */
export class Edit {
  private readonly sprites: Phaser.GameObjects.Image[] = [];
  private readonly centre = { x: 0, y: 0 };
  private readonly facing = { x: 1, y: 0 };
  private age = FADE_MS;
  private shown = 0;
  private swipes = 0;

  private readonly enemies: Enemies;
  private readonly run: Run;
  private readonly hit: (i: number) => void;

  constructor(scene: Phaser.Scene, enemies: Enemies, run: Run, hit: (i: number) => void) {
    this.enemies = enemies;
    this.run = run;
    this.hit = hit;
    for (let w = 0; w < WAYS; w++)
      this.sprites.push(scene.add.image(0, 0, TEXTURES[0]).setDepth(7).setVisible(false));
  }

  /**
   * Swipes toward faceX, faceY, with +1 PROJECTILE also behind Hakui, at rank 5 every ALL_WAYS_EVERY-th time all four
   * ways instead; always fires.
   */
  fire(x: number, y: number, faceX: number, faceY: number) {
    const { run } = this;
    const allWays = run.ranks.edit === MAX_RANK && ++this.swipes % ALL_WAYS_EVERY === 0;
    this.centre.x = x;
    this.centre.y = y;
    this.age = 0;
    this.shown = 0;
    this.swipe(faceX, faceY, allWays);
    if (run.projectile && !allWays) this.swipe(-faceX, -faceY, false);
    for (let w = this.shown; w < WAYS; w++) this.sprites[w].setVisible(false);
    return true;
  }

  private swipe(faceX: number, faceY: number, allWays: boolean) {
    const { enemies, run } = this;
    const { x, y } = this.centre;
    const length = Math.hypot(faceX, faceY);
    this.facing.x = faceX / length;
    this.facing.y = faceY / length;
    if (run.astray()) run.stray(this.facing);
    const arc = allWays ? 360 : run.power("edit");
    const blade = ARC_RADIUS * (allWays ? WIDE : 1) * run.area;
    for (let k = 0; k < enemies.count; k++) {
      const i = enemies.slot[k];
      const point = enemies.points[k];
      const reach = blade + ENEMIES[enemies.kinds[i]].radius;
      if (!enemies.alive[i] || !inSector(point, this.centre, this.facing, reach + SHOVE, arc)) continue;
      if (inSector(point, this.centre, this.facing, reach, arc)) this.hit(i);
      enemies.knock(i, x, y, KNOCK);
    }
    this.show(allWays);
  }

  /** Fades the swipe, which stays centred on Hakui. */
  update(ms: number, x: number, y: number) {
    if (this.age >= FADE_MS) return;
    this.age += ms;
    for (let w = 0; w < this.shown; w++) {
      if (this.age >= FADE_MS) this.sprites[w].setVisible(false);
      else this.sprites[w].setPosition(x, y).setAlpha(1 - this.age / FADE_MS);
    }
  }

  private show(allWays: boolean) {
    const rotation = Math.atan2(this.facing.y, this.facing.x);
    const texture = TEXTURES[this.run.ranks.edit - 1];
    const ways = allWays ? WAYS : 1;
    for (let w = 0; w < ways; w++)
      this.sprites[this.shown++]
        .setTexture(texture)
        .setPosition(this.centre.x, this.centre.y)
        .setRotation(rotation + (w * Math.PI * 2) / WAYS)
        .setScale((allWays ? WIDE : 1) * this.run.area)
        .setAlpha(1)
        .setVisible(true);
  }
}
