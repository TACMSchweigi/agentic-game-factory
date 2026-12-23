import Phaser from "phaser";
import { HEIGHT, WIDTH } from "../design/tokens";
import type { Blocks } from "../domain/blocks";
import type { Point } from "../domain/cluster";
import { ENEMIES, type EnemyKind, pickKind, type Shot } from "../domain/enemies";
import { sfx } from "../systems/sound";
import { dodge } from "./dodge";
import { Knock } from "./knock";

export const ENEMY_CAPACITY = 400;
// A factory's NullPointerExceptions appear this far from its centre, art px.
const SPAWN_RING = 14;
// A factory hatches nothing while this many slots are live, so the director's spawns keep the rest.
const HATCH_LIMIT = ENEMY_CAPACITY - 100;
// A split's copy appears this far from the enemy's centre, art px, so the two never look like one.
const SPLIT_GAP = 26;
// A hit paints the enemy white this long.
const FLASH_MS = 80;
const NO_SPLITS: readonly number[] = [];

/** What the scene does about the enemies; `leave` puts an outrun elite's sprite back near Hakui. */
type Events = {
  readonly kill: (x: number, y: number, kind: EnemyKind) => void;
  readonly hit: (x: number, y: number, amount: number, crit: boolean) => void;
  readonly shoot: (from: Point, shot: Shot) => void;
  readonly leave: (sprite: Point) => void;
};

/**
 * Every enemy on the field: a pool of ENEMY_CAPACITY sprites made once, walked by index. A slot is live while
 * `alive[i]`. Each frame, `points[0..count)` holds the live positions and `slot[k]` the pool index of `points[k]`.
 */
export class Enemies {
  readonly sprites: Phaser.GameObjects.Sprite[] = [];
  readonly alive = new Uint8Array(ENEMY_CAPACITY);
  readonly hp = new Float32Array(ENEMY_CAPACITY);
  /** HP at spawn: the kind's HP times `hpScale` then, the same for a split's copy. */
  readonly maxHp = new Float32Array(ENEMY_CAPACITY);
  /** What a spawn multiplies its kind's HP by, and every walk its speed: the scene sets them from the run time. */
  hpScale = 1;
  speedScale = 1;
  readonly kinds: EnemyKind[] = [];
  readonly points: Point[] = [];
  readonly slot = new Int16Array(ENEMY_CAPACITY);
  count = 0;
  /** Elites alive now. */
  elites = 0;
  /** Whether last frame's live enemies reached HATCH_LIMIT: `count` is rebuilt during the walk, so a factory reads this. */
  private crowded = false;
  private readonly pace = new Float32Array(ENEMY_CAPACITY);
  private readonly pushes = new Knock(ENEMY_CAPACITY);
  /** Ms until a factory hatches or a ranged kind shoots again; 0 for a kind that does neither. */
  private readonly timer = new Float32Array(ENEMY_CAPACITY);
  /** Ms the enemy still shows white from its last hit; it counts on the enemies' clock, so a GC pause holds it. */
  private readonly flash = new Float32Array(ENEMY_CAPACITY);
  /** Whether the next hit is dodged. */
  readonly dodge = new Uint8Array(ENEMY_CAPACITY);
  /** Set on every spawn: Elites starts the slot's attack over and clears it. */
  readonly fresh = new Uint8Array(ENEMY_CAPACITY);
  /** Whether Elites moves the enemy now, instead of its own walk. */
  readonly held = new Uint8Array(ENEMY_CAPACITY);
  /** Whether a skill's hit deals double damage now. */
  readonly weak = new Uint8Array(ENEMY_CAPACITY);
  // Hakui's position at the last update(): a dodge teleports next to it.
  private targetX = 0;
  private targetY = 0;
  // Ms the enemies have been awake: their walk animation stops while a GC pause passes them 0 ms.
  private clock = 0;
  private next = 0;
  private readonly blocks: Blocks;
  private readonly events: Events;

  constructor(scene: Phaser.Scene, blocks: Blocks, events: Events) {
    this.blocks = blocks;
    this.events = events;
    for (let i = 0; i < ENEMY_CAPACITY; i++) {
      this.sprites.push(scene.add.sprite(0, 0, "npe", 0).setDepth(5).setActive(false).setVisible(false));
      this.kinds.push("npe");
      this.points.push({ x: 0, y: 0 });
      // Each enemy runs a little faster or slower, so a swarm arrives strung out; once at Hakui they still stack.
      this.pace[i] = 0.85 + ((i * 37) % 31) / 100;
    }
  }

  /** Puts an enemy of `kind` at x, y; its pool index, or -1 when the pool is full. */
  spawn(kind: EnemyKind, x: number, y: number) {
    for (let n = 0; n < ENEMY_CAPACITY; n++) {
      const i = (this.next + n) % ENEMY_CAPACITY;
      if (this.alive[i]) continue;
      this.next = (i + 1) % ENEMY_CAPACITY;
      this.alive[i] = 1;
      this.kinds[i] = kind;
      const stats = ENEMIES[kind];
      // Whole HP: a share of a fraction may round above itself in a Float32Array and never reach its split.
      this.hp[i] = this.maxHp[i] = Math.round(stats.hp * this.hpScale);
      if (stats.elite) this.elites++;
      if (this.flash[i]) this.unflash(i);
      this.timer[i] = stats.hatch?.every ?? stats.ranged?.every ?? 0;
      this.dodge[i] = stats.dodges ? 1 : 0;
      this.pushes.reset(i);
      this.held[i] = this.weak[i] = 0;
      this.fresh[i] = 1;
      this.sprites[i]
        .setTexture(kind, 0)
        .setOrigin(0.5)
        .setScale(1)
        .setPosition(x, y)
        .setActive(true)
        .setVisible(true);
      return i;
    }
    return -1;
  }

  /** Moves every live enemy toward tx, ty for `ms`, around the blocks in its way, and refreshes `points`. */
  update(ms: number, tx: number, ty: number) {
    this.clock += ms;
    this.crowded = this.count >= HATCH_LIMIT;
    this.count = 0;
    this.targetX = tx;
    this.targetY = ty;
    for (let i = 0; i < ENEMY_CAPACITY; i++) {
      if (!this.alive[i]) continue;
      const sprite = this.sprites[i];
      const stats = ENEMIES[this.kinds[i]];
      const speed = stats.speed * this.pace[i] * this.speedScale;
      const distance = Math.hypot(tx - sprite.x, ty - sprite.y);
      // A push faster than the enemy's own walk stops the walk, or the walk would cancel most of the push.
      const pushed = this.pushes.drift(i, sprite, ms);
      if (!this.held[i] && pushed < speed && distance > (stats.ranged?.keep ?? 0))
        this.blocks.walk(sprite, tx, ty, (speed * ms) / 1000, stats.radius);
      else this.blocks.push(sprite, stats.radius);
      sprite.setFrame(Math.floor(this.clock / 200 + i) % 2);
      this.countDown(i, ms, distance);
      this.points[this.count].x = sprite.x;
      this.points[this.count].y = sprite.y;
      this.slot[this.count++] = i;
    }
  }

  /** Runs down enemy `i`'s hit flash and its action timer, `distance` from Hakui. */
  private countDown(i: number, ms: number, distance: number) {
    if (this.flash[i] && (this.flash[i] -= ms) <= 0) this.unflash(i);
    if (this.timer[i] && (this.timer[i] -= ms) <= 0) this.act(i, distance);
  }

  private unflash(i: number) {
    this.flash[i] = 0;
    this.sprites[i].setTintMode(Phaser.TintModes.MULTIPLY);
  }

  /**
   * Pool index of the live enemy touching a circle at x, y of `radius` that hurts most, a stunning one winning a tie,
   * or -1: an NPE stacked on Hakui never hides a CheckedException's stun.
   */
  strongest(x: number, y: number, radius: number) {
    let best = -1;
    for (let i = 0; i < ENEMY_CAPACITY; i++) {
      if (!this.alive[i]) continue;
      const stats = ENEMIES[this.kinds[i]];
      if ((this.sprites[i].x - x) ** 2 + (this.sprites[i].y - y) ** 2 > (radius + stats.radius) ** 2)
        continue;
      const top = best < 0 ? undefined : ENEMIES[this.kinds[best]];
      if (!top || stats.damage > top.damage || (stats.damage === top.damage && stats.stuns && !top.stuns))
        best = i;
    }
    return best;
  }

  /** Pool index of the first live enemy touching a circle at x, y of `radius`, or -1. */
  touching(x: number, y: number, radius: number) {
    for (let i = 0; i < ENEMY_CAPACITY; i++)
      if (
        this.alive[i] &&
        (this.sprites[i].x - x) ** 2 + (this.sprites[i].y - y) ** 2 <=
          (radius + ENEMIES[this.kinds[i]].radius) ** 2
      )
        return i;
    return -1;
  }

  private act(i: number, distance: number) {
    const { hatch, ranged } = ENEMIES[this.kinds[i]];
    if (ranged) {
      this.timer[i] += ranged.every;
      if (distance <= ranged.range) this.events.shoot(this.sprites[i], ranged);
      return;
    }
    const { x, y } = this.sprites[i];
    const { every, count, mix } = hatch!;
    this.timer[i] += every;
    if (this.crowded) return;
    for (let n = 0; n < count; n++) {
      const angle = (n / count) * Math.PI * 2;
      const kind = pickKind(mix, Math.random());
      if (this.spawn(kind, x + Math.cos(angle) * SPAWN_RING, y + Math.sin(angle) * SPAWN_RING) < 0) return;
    }
  }

  /**
   * Pool index of the live enemy nearest to x, y within `range` that `skip` does not mark, or -1; only those on
   * screen, which the camera centres on x, y: Grep shoots only what the player can see.
   */
  nearest(x: number, y: number, range: number, skip: Uint8Array) {
    let best = -1;
    let bestD2 = range * range;
    for (let i = 0; i < ENEMY_CAPACITY; i++) {
      if (!this.alive[i] || skip[i]) continue;
      const dx = this.sprites[i].x - x;
      const dy = this.sprites[i].y - y;
      const d2 = dx * dx + dy * dy;
      if (d2 > bestD2 || Math.abs(dx) > WIDTH / 2 || Math.abs(dy) > HEIGHT / 2) continue;
      best = i;
      bestD2 = d2;
    }
    return best;
  }

  /**
   * Deals `amount` to enemy `i`, `crit` or not, unless it dodges; no hit takes it past its next split. True when it
   * died.
   */
  damage(i: number, amount: number, crit = false) {
    if (!this.alive[i]) return false;
    if (this.dodge[i]) {
      this.dodge[i] = 0;
      dodge(this.blocks, this.sprites[i], this.targetX, this.targetY);
      return false;
    }
    return this.strike(i, amount, crit, this.nextSplit(i));
  }

  /** The HP at which enemy `i` splits next, or 0. */
  private nextSplit(i: number) {
    const { splits = NO_SPLITS } = ENEMIES[this.kinds[i]];
    const hp = this.maxHp[i];
    for (let s = 0; s < splits.length; s++) if (hp * splits[s] < this.hp[i]) return hp * splits[s];
    return 0;
  }

  /** The most HP enemy `i` can have now: its HP at spawn, or for a split one the HP at the split that made it. */
  private ceiling(i: number) {
    const { splits = NO_SPLITS } = ENEMIES[this.kinds[i]];
    const hp = this.maxHp[i];
    for (let s = splits.length - 1; s >= 0; s--) if (hp * splits[s] >= this.hp[i]) return hp * splits[s];
    return hp;
  }

  /** A full GC: every live enemy back at full HP, a split one at the HP its split left it. */
  heal() {
    for (let i = 0; i < ENEMY_CAPACITY; i++) if (this.alive[i]) this.hp[i] = this.ceiling(i);
  }

  /** Takes `amount` off enemy `i` down to `floor`, where it splits, or at 0 dies, which frees its slot. */
  private strike(i: number, amount: number, crit: boolean, floor: number) {
    const sprite = this.sprites[i];
    this.hp[i] = Math.max(floor, this.hp[i] - amount);
    this.flash[i] = FLASH_MS;
    sprite.setTintMode(Phaser.TintModes.FILL);
    sfx.hit();
    this.events.hit(sprite.x, sprite.y, amount, crit);
    if (this.hp[i] > floor) return false;
    if (floor) {
      sfx.split();
      const angle = Math.random() * Math.PI * 2;
      const { x, y } = sprite;
      const kind = this.kinds[i];
      const copy = this.spawn(kind, x + Math.cos(angle) * SPLIT_GAP, y + Math.sin(angle) * SPLIT_GAP);
      if (copy < 0) return false;
      this.hp[copy] = floor;
      this.maxHp[copy] = this.maxHp[i];
      return false;
    }
    this.free(i);
    if (ENEMIES[this.kinds[i]].elite) this.elites--;
    this.events.kill(sprite.x, sprite.y, this.kinds[i]);
    return true;
  }

  private free(i: number) {
    this.alive[i] = 0;
    this.sprites[i].setActive(false).setVisible(false);
  }

  /** KILL -9: kills every live enemy within halfWidth, halfHeight of x, y; none dodges it or splits. */
  killInView(x: number, y: number, halfWidth: number, halfHeight: number) {
    for (let i = 0; i < ENEMY_CAPACITY; i++)
      if (
        this.alive[i] &&
        Math.abs(this.sprites[i].x - x) <= halfWidth &&
        Math.abs(this.sprites[i].y - y) <= halfHeight
      )
        this.strike(i, this.hp[i], false, 0);
  }

  /**
   * Pushes live enemy `i` straight away from x, y at `speed` px/s, unless a faster push is already under way: a weak
   * hit never cancels a strong one. Nothing pushes an elite.
   */
  knock(i: number, x: number, y: number, speed: number) {
    if (this.alive[i] && !ENEMIES[this.kinds[i]].elite)
      this.pushes.push(i, this.sprites[i].x - x, this.sprites[i].y - y, speed);
  }

  /** Pushes every live enemy within `radius` of cx, cy away from `from` at `speed` px/s. */
  shove(cx: number, cy: number, radius: number, from: Point, speed: number) {
    const r2 = radius * radius;
    for (let i = 0; i < ENEMY_CAPACITY; i++)
      if (this.alive[i] && (this.sprites[i].x - cx) ** 2 + (this.sprites[i].y - cy) ** 2 <= r2)
        this.knock(i, from.x, from.y, speed);
  }

  /** Removes every enemy farther than `range` from x, y, so a pool slot left behind comes back; an elite returns. */
  cull(x: number, y: number, range: number) {
    const r2 = range * range;
    for (let i = 0; i < ENEMY_CAPACITY; i++) {
      const sprite = this.sprites[i];
      if (!this.alive[i] || (sprite.x - x) ** 2 + (sprite.y - y) ** 2 <= r2) continue;
      if (ENEMIES[this.kinds[i]].elite) this.events.leave(sprite);
      else this.free(i);
    }
  }
}
