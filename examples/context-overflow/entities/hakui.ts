import type Phaser from "phaser";

// The cursor above Hakui's head blinks like a terminal's: on, then off, this many ms each.
const BLINK_MS = 530;
// A one-pixel bob while Hakui walks, every this many ms.
const STEP_MS = 140;

/** The player: moves by a direction and a step length, faces where it walks, blinks its cursor. */
export class Hakui {
  readonly sprite: Phaser.GameObjects.Sprite;
  private walkedMs = 0;

  constructor(scene: Phaser.Scene) {
    this.sprite = scene.add.sprite(0, 0, "hakui", 0).setDepth(10);
  }

  get x() {
    return this.sprite.x;
  }
  get y() {
    return this.sprite.y;
  }

  /** Moves `step` art px along dx, dy (each -1, 0 or 1), diagonals at the same speed. */
  move(dx: number, dy: number, step: number, now: number, delta: number) {
    const moving = dx !== 0 || dy !== 0;
    if (moving) {
      const scale = step / Math.hypot(dx, dy);
      this.sprite.x += dx * scale;
      this.sprite.y += dy * scale;
      if (dx) this.sprite.flipX = dx < 0;
      this.walkedMs += delta;
    } else this.walkedMs = 0;
    this.sprite.setFrame(Math.floor(now / BLINK_MS) % 2);
    this.sprite.setOrigin(0.5, Math.floor(this.walkedMs / STEP_MS) % 2 ? 0.5625 : 0.5);
  }
}
