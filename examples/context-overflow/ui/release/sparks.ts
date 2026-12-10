import type Phaser from "phaser";
import { TINT } from "../../design/tokens";
import type { UiLayer } from "../layer";

const CAPACITY = 96;
const LIFE_MS = 900;
const GRAVITY = 380;
const COLORS = [TINT.spark, TINT.flash, TINT.white, TINT.hakuiLight];

/** Screen-fixed sparks that burst out, fall and fade: a pool of CAPACITY 2x2 squares, moved by hand. */
export class Sparks {
  private readonly sprites: Phaser.GameObjects.Image[] = [];
  private readonly vx = new Float32Array(CAPACITY);
  private readonly vy = new Float32Array(CAPACITY);
  private readonly life = new Float32Array(CAPACITY);
  private next = 0;

  constructor(scene: Phaser.Scene, layer: UiLayer, depth: number) {
    for (let i = 0; i < CAPACITY; i++)
      this.sprites.push(
        layer.ui(scene.add.image(0, 0, "pixel").setScale(2).setDepth(depth).setVisible(false)),
      );
  }

  /** Throws `count` sparks out of x, y at up to `speed` px/s, mostly upward; the oldest are reused first. */
  burst(x: number, y: number, count: number, speed: number) {
    for (let n = 0; n < count; n++) {
      const i = this.next;
      this.next = (i + 1) % CAPACITY;
      const angle = Math.PI * (1.1 + Math.random() * 0.8) + (Math.random() - 0.5) * 1.2;
      const v = speed * (0.4 + Math.random() * 0.6);
      this.vx[i] = Math.cos(angle) * v;
      this.vy[i] = Math.sin(angle) * v;
      this.life[i] = LIFE_MS * (0.6 + Math.random() * 0.4);
      this.sprites[i]
        .setPosition(x, y)
        .setTint(COLORS[i % COLORS.length])
        .setAlpha(1)
        .setVisible(true);
    }
  }

  update(ms: number) {
    const s = ms / 1000;
    for (let i = 0; i < CAPACITY; i++) {
      if (this.life[i] <= 0) continue;
      this.life[i] -= ms;
      const sprite = this.sprites[i];
      if (this.life[i] <= 0) {
        sprite.setVisible(false);
        continue;
      }
      this.vy[i] += GRAVITY * s;
      sprite
        .setPosition(sprite.x + this.vx[i] * s, sprite.y + this.vy[i] * s)
        .setAlpha(this.life[i] / LIFE_MS);
    }
  }

  clear() {
    for (let i = 0; i < CAPACITY; i++) {
      this.life[i] = 0;
      this.sprites[i].setVisible(false);
    }
  }
}
