import type Phaser from "phaser";
import { TINT } from "../../design/tokens";
import type { Blocks } from "../../domain/blocks";
import { Charge, CHARGE } from "../../domain/charge";
import { ENEMIES } from "../../domain/enemies";
import { sfx } from "../../systems/sound";
import { ENEMY_CAPACITY, type Enemies } from "../enemies";

// A StackOverflowError splits into at most 8.
const FAMILY = 8;
// Two walking copies closer than GAP px push each other apart at up to SPREAD px/s, so each reads as one to fight and
// one blast does not hit them all.
const SPREAD = 160;
const GAP = 60;
// Copies charge up to this much later than each other, so a family's dashes do not come all at once.
const STAGGER_MS = 1500;
// While aiming it shakes one art px to each side, every this many ms.
const SHAKE_MS = 40;

/** A StackOverflowError's recursive charge: moves it, shows the path of its next dash and its daze. */
export class Recursion {
  /** By pool slot of the enemy. */
  readonly charges = Array.from({ length: ENEMY_CAPACITY }, () => new Charge());
  /** The path of each dash, filled from the elite outward while it aims. */
  private readonly lanes: { path: Phaser.GameObjects.Image; fill: Phaser.GameObjects.Image }[] = [];
  private used = 0;
  /** Pool slots of the copies that acted this frame. */
  private readonly family = new Int16Array(FAMILY);
  private count = 0;
  private readonly enemies: Enemies;
  private readonly blocks: Blocks;

  constructor(scene: Phaser.Scene, enemies: Enemies, blocks: Blocks) {
    this.enemies = enemies;
    this.blocks = blocks;
    const lane = (alpha: number) =>
      scene.add
        .image(0, 0, "pixel")
        .setOrigin(0, 0.5)
        .setTint(TINT.error)
        .setDepth(3)
        .setAlpha(alpha)
        .setVisible(false);
    for (let n = 0; n < FAMILY; n++) this.lanes.push({ path: lane(0.15), fill: lane(0.3) });
  }

  /** Hides last frame's lanes; act() shows this frame's. */
  clear() {
    for (let n = 0; n < this.used; n++) {
      this.lanes[n].path.setVisible(false);
      this.lanes[n].fill.setVisible(false);
    }
    this.used = this.count = 0;
  }

  /** Advances enemy `i`'s charge by `ms` with Hakui at x, y. */
  act(i: number, ms: number, x: number, y: number) {
    const { enemies } = this;
    const charge = this.charges[i];
    const sprite = enemies.sprites[i];
    if (enemies.fresh[i]) charge.reset(Math.random() * STAGGER_MS);
    const before = charge.phase;
    const px = charge.tick(ms, x - sprite.x, y - sprite.y);
    if (px) {
      sprite.setPosition(sprite.x + charge.dx * px, sprite.y + charge.dy * px);
      this.blocks.push(sprite, ENEMIES[enemies.kinds[i]].radius);
    }
    if (this.count < FAMILY) this.family[this.count++] = i;
    if (charge.phase !== before) this.enter(i, charge.phase);
    if (charge.phase === "aim") this.aim(i);
  }

  /** Moves the walking copies apart; call once every copy acted. */
  spread(ms: number) {
    const { sprites } = this.enemies;
    for (let a = 1; a < this.count; a++)
      for (let b = 0; b < a; b++) {
        const one = sprites[this.family[a]];
        const two = sprites[this.family[b]];
        const dx = one.x - two.x;
        const dy = one.y - two.y;
        const distance = Math.hypot(dx, dy) || 1;
        if (distance >= GAP) continue;
        const step = ((SPREAD * ms) / 1000) * (1 - distance / GAP);
        this.step(a, (dx / distance) * step, (dy / distance) * step);
        this.step(b, (-dx / distance) * step, (-dy / distance) * step);
      }
  }

  private step(n: number, dx: number, dy: number) {
    const i = this.family[n];
    if (this.charges[i].phase !== "walk") return;
    this.enemies.sprites[i].x += dx;
    this.enemies.sprites[i].y += dy;
  }

  private enter(i: number, phase: Charge["phase"]) {
    const { enemies } = this;
    enemies.held[i] = phase === "walk" ? 0 : 1;
    enemies.weak[i] = phase === "dazed" ? 1 : 0;
    enemies.sprites[i].setOrigin(0.5).setTexture(phase === "dazed" ? "dazed" : enemies.kinds[i], 0);
    if (phase === "dash") sfx.dash();
    if (phase === "dazed") sfx.dazed();
  }

  private aim(i: number) {
    const { dx, dy, left, length } = this.charges[i];
    const sprite = this.enemies.sprites[i];
    sprite.setOrigin(0.5 + (Math.floor(left / SHAKE_MS) % 2 ? 1 : -1) / sprite.width, 0.5);
    if (this.used === FAMILY) return;
    const { radius } = ENEMIES[this.enemies.kinds[i]];
    const { path, fill } = this.lanes[this.used++];
    const angle = Math.atan2(dy, dx);
    const reach = CHARGE.px + radius;
    path.setPosition(sprite.x, sprite.y).setRotation(angle).setVisible(true);
    path.setDisplaySize(reach, 2 * radius);
    fill.setPosition(sprite.x, sprite.y).setRotation(angle).setVisible(true);
    fill.setDisplaySize(reach * (1 - left / length), 2 * radius);
  }
}
