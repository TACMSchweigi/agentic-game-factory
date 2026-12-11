import type Phaser from "phaser";
import { HEIGHT, WIDTH } from "../design/tokens";
import { EXIT_AT } from "../domain/run";

// It starts at SPEED px/s, faster than a run with Faster inference x7 (243 px/s), and gains ACCELERATION px/s every
// second, since Faster inference has no cap: no build outruns it for long.
const SPEED = 300;
const ACCELERATION = 100;
// Contact radius, art px.
const RADIUS = 10;
// It arrives this far from Hakui: off-screen in every direction.
const DISTANCE = Math.hypot(WIDTH, HEIGHT) / 2 + 16;

/**
 * System.exit(0), which ends every run at EXIT_AT: one sprite outside the enemy pool, so no skill aims at it, KILL -9
 * and culling never reach it. It walks while visible.
 */
export class SystemExit {
  readonly sprite: Phaser.GameObjects.Sprite;

  constructor(scene: Phaser.Scene) {
    this.sprite = scene.add.sprite(0, 0, "exit", 0).setDepth(6).setVisible(false);
  }

  /**
   * From run time `seconds` EXIT_AT on, arrives off-screen, then walks `ms` toward tx, ty; whether it touches a circle
   * there of `radius`.
   */
  update(ms: number, seconds: number, tx: number, ty: number, radius: number) {
    const { sprite } = this;
    if (!sprite.visible) {
      if (seconds < EXIT_AT) return false;
      const angle = Math.random() * Math.PI * 2;
      sprite.setPosition(tx + Math.cos(angle) * DISTANCE, ty + Math.sin(angle) * DISTANCE).setVisible(true);
    }
    const distance = Math.hypot(tx - sprite.x, ty - sprite.y);
    const speed = SPEED + ACCELERATION * (seconds - EXIT_AT);
    const step = Math.min(1, (speed * ms) / 1000 / (distance || 1));
    sprite.x += (tx - sprite.x) * step;
    sprite.y += (ty - sprite.y) * step;
    sprite.setFrame(Math.floor(seconds * 5) % 2);
    return Math.hypot(tx - sprite.x, ty - sprite.y) <= radius + RADIUS;
  }
}
