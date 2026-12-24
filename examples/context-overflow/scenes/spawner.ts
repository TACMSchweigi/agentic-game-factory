import { HEIGHT, WIDTH } from "../design/tokens";
import type { Blocks } from "../domain/blocks";
import type { Point } from "../domain/cluster";
import { Director } from "../domain/director";
import { eliteKind, EliteTimer } from "../domain/elites";
import { ENEMIES, type EnemyKind, spawnKind } from "../domain/enemies";
import type { Enemies } from "../entities/enemies";
import { PRACTICE, PRACTICE_ENEMY } from "../systems/practice";

// Enemies arrive this far outside the view's edge: half the widest enemy, an OutOfMemoryError.
const SPAWN_MARGIN = 23;
// A swarm comes in from one direction, spread over this many art px.
const SWARM_SPREAD = 60;

/** Brings the enemies in, just off-screen around Hakui. */
export class Spawner {
  private readonly director = new Director();
  private readonly elite = new EliteTimer(Math.random);
  private readonly due = { singles: 0, swarm: 0 };
  private readonly spot = { x: 0, y: 0 };
  private readonly enemies: Enemies;
  private readonly blocks: Blocks;
  private readonly hakui: Readonly<Point>;

  constructor(enemies: Enemies, blocks: Blocks, hakui: Readonly<Point>) {
    this.enemies = enemies;
    this.blocks = blocks;
    this.hakui = hakui;
  }

  update(ms: number, seconds: number) {
    if (PRACTICE_ENEMY && !this.enemies.count) this.spawn(PRACTICE_ENEMY, Math.random() * Math.PI * 2, 0);
    if (PRACTICE) return;
    const { singles, swarm } = this.director.tick(ms, seconds, this.due);
    for (let i = 0; i < singles; i++) {
      const kind = spawnKind(seconds, Math.random());
      const at = Math.random() * Math.PI * 2;
      this.spawn(kind, at, 0);
      if (Math.random() < (ENEMIES[kind].pair ?? 0)) this.spawn(kind, at, SWARM_SPREAD);
    }
    const angle = Math.random() * Math.PI * 2;
    for (let i = 0; i < swarm; i++) this.spawn("npe", angle, SWARM_SPREAD);
    if (this.enemies.elites || !this.elite.tick(ms)) return;
    if (this.spawn(eliteKind(seconds, Math.random()), angle, 0) >= 0) this.elite.restart(Math.random);
  }

  /** Spawns off-screen at `angle` from Hakui; the pool index, or -1 when the pool is full. */
  spawn(kind: EnemyKind, angle: number, spread: number) {
    this.place(this.spot, angle, spread);
    return this.enemies.spawn(kind, this.spot.x, this.spot.y);
  }

  /**
   * Puts `p` where a ray from Hakui at `angle` leaves the view, SPAWN_MARGIN outside it. A swarm's `spread` goes along
   * that edge, so none of it lands on screen. A spot on a block moves on outward: pushed out, it could enter the view.
   */
  place(p: Point, angle: number, spread: number) {
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const toSide = (WIDTH / 2 + SPAWN_MARGIN) / Math.abs(cos);
    const toTop = (HEIGHT / 2 + SPAWN_MARGIN) / Math.abs(sin);
    const side = (Math.random() - 0.5) * spread;
    const edge = Math.min(toSide, toTop);
    p.x = this.hakui.x + cos * edge + (toSide <= toTop ? 0 : side);
    p.y = this.hakui.y + sin * edge + (toSide <= toTop ? side : 0);
    while (this.blocks.covers(p.x, p.y)) {
      p.x += cos * SPAWN_MARGIN;
      p.y += sin * SPAWN_MARGIN;
    }
  }
}
