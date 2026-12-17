import type Phaser from "phaser";
import { ENEMIES } from "../../domain/enemies";
import { DUMP, Heap, LEAK } from "../../domain/heap";
import { sfx } from "../../systems/sound";
import type { Enemies } from "../enemies";
import type { Tokens } from "../tokens";
import { HeapBlast } from "./blast";

// What it ate lands in this many tokens, up to this many art px around it.
const PIECES = 12;
const SCATTER = 34;
// A heap dump farther from Hakui than this, in art px, makes no sound and shakes nothing.
const HEARD = 400;

/** An OutOfMemoryError's attacks: it eats tokens and dumps its heap. One heap, since one elite comes at a time. */
export class Leak {
  readonly heap = new Heap();
  private readonly blast: HeapBlast;
  private readonly camera: Phaser.Cameras.Scene2D.Camera;
  private readonly enemies: Enemies;
  private readonly tokens: Tokens;

  constructor(scene: Phaser.Scene, enemies: Enemies, tokens: Tokens) {
    this.blast = new HeapBlast(scene);
    this.camera = scene.cameras.main;
    this.enemies = enemies;
    this.tokens = tokens;
  }

  /** Runs the last burst on for `ms` and hides the warning; act() shows it again. */
  clear(ms: number) {
    this.blast.update(ms);
    this.blast.warn(0, 0, 0);
  }

  /** Advances enemy `i` by `ms` with Hakui at x, y; the damage of a heap dump that reaches it there, or 0. */
  act(i: number, ms: number, x: number, y: number) {
    const { enemies, heap, blast } = this;
    const sprite = enemies.sprites[i];
    if (enemies.fresh[i]) heap.reset();
    const burst = heap.tick(ms);
    if (heap.hungry) this.feed(i, ms);
    sprite.setScale(heap.scale);
    enemies.held[i] = heap.warning > 0 ? 1 : 0;
    blast.warn(sprite.x, sprite.y, heap.warning);
    if (!burst) return 0;
    blast.burst(sprite.x, sprite.y);
    if (Math.hypot(sprite.x - x, sprite.y - y) < HEARD) {
      sfx.dump();
      this.camera.shake(220, 0.003);
    }
    return blast.reaches(x, y) ? DUMP.damage : 0;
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
