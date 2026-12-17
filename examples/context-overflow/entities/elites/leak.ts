import type Phaser from "phaser";
import { ENEMIES } from "../../domain/enemies";
import { AFTERSHOCK, DUMP, Heap, LEAK } from "../../domain/heap";
import { sfx } from "../../systems/sound";
import type { Enemies } from "../enemies";
import type { Tokens } from "../tokens";
import { HeapBlast } from "./blast";

// What it ate lands in this many tokens, up to this many art px around it.
const PIECES = 12;
const SCATTER = 34;

/** An OutOfMemoryError's attacks: it eats tokens, dumps its heap and sends an aftershock to where Hakui stood. One heap, since one elite comes at a time. */
export class Leak {
  readonly heap = new Heap();
  private readonly blast: HeapBlast;
  private readonly aftershock: HeapBlast;
  // Where the aftershock bursts.
  private readonly spot = { x: 0, y: 0 };
  private readonly camera: Phaser.Cameras.Scene2D.Camera;
  private readonly enemies: Enemies;
  private readonly tokens: Tokens;

  constructor(scene: Phaser.Scene, enemies: Enemies, tokens: Tokens) {
    this.blast = new HeapBlast(scene, DUMP.radius);
    this.aftershock = new HeapBlast(scene, AFTERSHOCK.radius);
    this.camera = scene.cameras.main;
    this.enemies = enemies;
    this.tokens = tokens;
  }

  /** Runs the last bursts on for `ms` and hides the warnings; act() shows them again. */
  clear(ms: number) {
    this.blast.update(ms);
    this.blast.warn(0, 0, 0);
    this.aftershock.update(ms);
    this.aftershock.warn(0, 0, 0);
  }

  /** Advances enemy `i` by `ms` with Hakui at x, y; the damage of an explosion that reaches it there, or 0. */
  act(i: number, ms: number, x: number, y: number) {
    const { enemies, heap, blast } = this;
    const sprite = enemies.sprites[i];
    if (enemies.fresh[i]) heap.reset();
    const burst = heap.tick(ms);
    if (heap.hungry) this.feed(i, ms);
    sprite.setScale(heap.scale);
    enemies.held[i] = heap.warning > 0 ? 1 : 0;
    blast.warn(sprite.x, sprite.y, heap.warning);
    // Before the dump, which starts the next aftershock.
    const shock = this.shock(ms, x, y);
    if (!burst) return shock;
    blast.burst(sprite.x, sprite.y);
    if (Math.hypot(sprite.x - x, sprite.y - y) < AFTERSHOCK.range) {
      this.boom();
      heap.shock();
      this.spot.x = x;
      this.spot.y = y;
    }
    return blast.reaches(x, y) ? DUMP.damage : shock;
  }

  /** Advances the aftershock by `ms`; its damage when it bursts with Hakui at x, y inside, else 0. */
  private shock(ms: number, x: number, y: number) {
    const { heap, aftershock, spot } = this;
    const burst = heap.tickShock(ms);
    aftershock.warn(spot.x, spot.y, heap.shockWarning);
    if (!burst) return 0;
    aftershock.burst(spot.x, spot.y);
    this.boom();
    return aftershock.reaches(x, y) ? AFTERSHOCK.damage : 0;
  }

  private boom() {
    sfx.dump();
    this.camera.shake(220, 0.003);
  }

  private feed(i: number, ms: number) {
    const { enemies, heap } = this;
    const { x, y } = enemies.sprites[i];
    const xp = this.tokens.feed(ms, x, y, LEAK.reach);
    if (!xp) return;
    heap.eat(xp);
    enemies.hp[i] = Math.min(ENEMIES[enemies.kinds[i]].hp, enemies.hp[i] + LEAK.heal);
  }

  /** Drops everything it ate around x, y, where it died. */
  spill(x: number, y: number) {
    const { xp } = this.heap;
    for (let n = 0; xp && n < PIECES; n++) {
      const angle = (n / PIECES) * Math.PI * 2;
      const distance = SCATTER * Math.sqrt(Math.random());
      this.tokens.drop(x + Math.cos(angle) * distance, y + Math.sin(angle) * distance, xp / PIECES);
    }
    this.heap.reset();
  }
}
