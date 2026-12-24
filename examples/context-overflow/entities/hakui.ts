import Phaser from "phaser";
import { TINT } from "../design/tokens";
import type { Blocks } from "../domain/blocks";
import type { Run } from "../domain/run";
import type { BuildSite } from "../domain/site";
import { Aura } from "./aura";
import { KNOCK_DECAY_MS } from "./knock";

// The cursor above Hakui's head blinks like a terminal's: on, then off, this many ms each.
const BLINK_MS = 530;
// A one-pixel bob while Hakui walks, every this many ms.
const STEP_MS = 140;
// A hit tints Hakui red this long, then it blinks every FLICKER_MS until its invulnerability ends.
const RED_MS = 120;
const FLICKER_MS = 70;
// The health bar under Hakui, as in Vampire Survivors: as wide as the sprite, just under its feet.
const BAR = { w: 14, h: 2, y: 10 };

// Its body against a block of code, art px: wider than for contact, so the sprite stops at the edge, not on it.
const BODY = 7;

/** The player: moves by a direction and a step length, faces where it walks, blinks its cursor, shows its hurt. */
export class Hakui {
  readonly sprite: Phaser.GameObjects.Sprite;
  private readonly aura: Aura;
  private readonly track: Phaser.GameObjects.Image;
  private readonly fill: Phaser.GameObjects.Image;
  private walkedMs = 0;
  private hurtAt = -Infinity;
  private hurtUntil = -Infinity;
  private knockX = 0;
  private knockY = 0;
  private readonly world: { readonly blocks: Blocks; readonly site: BuildSite };

  /** Reads `world.site` each step: the wild build site takes the mild one's place during a run. */
  constructor(scene: Phaser.Scene, world: { readonly blocks: Blocks; readonly site: BuildSite }) {
    this.world = world;
    this.sprite = scene.add.sprite(0, 0, "hakui", 0).setDepth(10);
    this.aura = new Aura(scene);
    const bar = (tint: number) =>
      scene.add
        .image(0, 0, "pixel")
        .setOrigin(0, 0.5)
        .setDisplaySize(BAR.w, BAR.h)
        .setTint(tint)
        .setDepth(11);
    this.track = bar(TINT.outline);
    this.fill = bar(TINT.error);
  }

  get x() {
    return this.sprite.x;
  }
  get y() {
    return this.sprite.y;
  }

  /** Moves `step` art px along dx, dy (each -1, 0 or 1), diagonals at the same speed, as far as a block lets it, shoving loose lines along. */
  move(dx: number, dy: number, step: number, now: number, delta: number) {
    const { sprite } = this;
    if (this.knockX || this.knockY) this.drift(delta);
    const scale = dx && dy ? step * Math.SQRT1_2 : step;
    if (dx || dy) {
      sprite.x += dx * scale;
      sprite.y += dy * scale;
      if (dx) sprite.flipX = dx < 0;
      this.walkedMs += delta;
    } else this.walkedMs = 0;
    this.world.site.shove(sprite, BODY, dx * scale, dy * scale);
    this.world.blocks.push(sprite, BODY);
    sprite.setFrame(Math.floor(now / BLINK_MS) % 2);
    sprite.setOrigin(0.5, Math.floor(this.walkedMs / STEP_MS) % 2 ? 0.5625 : 0.5);
    const left = Math.round(sprite.x - BAR.w / 2);
    const top = Math.round(sprite.y + BAR.y);
    this.track.setPosition(left, top);
    this.fill.setPosition(left, top);
  }

  /** Carries Hakui along its knockback for `ms`, which slows it down as an enemy's push does. */
  private drift(ms: number) {
    this.sprite.x += (this.knockX * ms) / 1000;
    this.sprite.y += (this.knockY * ms) / 1000;
    const decay = Math.exp(-ms / KNOCK_DECAY_MS);
    this.knockX *= decay;
    this.knockY *= decay;
    if (Math.hypot(this.knockX, this.knockY) < 1) this.knockX = this.knockY = 0;
  }

  /** Pushes Hakui straight away from x, y at `speed` px/s. */
  knock(x: number, y: number, speed: number) {
    const dx = this.sprite.x - x;
    const dy = this.sprite.y - y;
    const length = Math.hypot(dx, dy) || 1;
    this.knockX = (dx / length) * speed;
    this.knockY = (dy / length) * speed;
  }

  /** Starts the red flash and the blinking at run time `now`, for an invulnerability of `ms`. */
  hurt(now: number, ms: number) {
    this.hurtAt = now;
    this.hurtUntil = now + ms;
  }

  /** Fills the bar under Hakui to `fraction` of its HP; any HP left shows at least one pixel. */
  health(fraction: number) {
    this.fill.setDisplaySize(Math.ceil(BAR.w * Math.max(0, fraction)), BAR.h);
  }

  /** Shows what the run did to Hakui this frame: its hurt, LONG THINK's glow and TRY/CATCH's shield. */
  show(ms: number, run: Run) {
    this.showHurt(run.ms);
    this.aura.update(ms, this.x, this.y, run);
  }

  /** Shows the hurt look at run time `now`: red right after a hit, then blinking until the invulnerability ends. */
  showHurt(now: number) {
    const { sprite } = this;
    const red = now - this.hurtAt < RED_MS;
    if (red !== (sprite.tintMode === Phaser.TintModes.FILL))
      if (red) sprite.setTint(TINT.error).setTintMode(Phaser.TintModes.FILL);
      else sprite.clearTint().setTintMode(Phaser.TintModes.MULTIPLY);
    sprite.setVisible(now >= this.hurtUntil || red || Math.floor((now - this.hurtAt) / FLICKER_MS) % 2 === 0);
  }
}
