import type Phaser from "phaser";
import { BYTES, DUMP_FRAMES } from "../../design/art";
import { TINT } from "../../design/tokens";
import { DUMP } from "../../domain/heap";
import { flashStrength } from "../../systems/settings";

const BLAST_MS = 600;
const SHARDS = 28;
const SHARD_MS = 900;
// The bytes fly off this fast, art px per second, the slowest and the fastest, and slow down to a stop.
const SPEED = { min: 90, max: 260 };
const COLORS = [TINT.flash, TINT.spark, TINT.hakuiLight, TINT.error, TINT.token];

/** An explosion reaching `radius` art px: the circle that warns of it, its blast, and the bytes it throws out. */
export class HeapBlast {
  private readonly ring: Phaser.GameObjects.Image;
  private readonly disc: Phaser.GameObjects.Image;
  private readonly blast: Phaser.GameObjects.Image;
  private readonly shards: Phaser.GameObjects.Image[] = [];
  private readonly vx = new Float32Array(SHARDS);
  private readonly vy = new Float32Array(SHARDS);
  private age = Infinity;
  private readonly radius: number;

  constructor(scene: Phaser.Scene, radius: number) {
    this.radius = radius;
    const scale = radius / DUMP.radius;
    this.ring = scene.add.image(0, 0, "dump-ring").setScale(scale).setDepth(3).setVisible(false);
    this.disc = scene.add.image(0, 0, "dump-disc").setDepth(3).setAlpha(0.5).setVisible(false);
    this.blast = scene.add.image(0, 0, "dump", 0).setScale(scale).setDepth(8).setVisible(false);
    for (let n = 0; n < SHARDS; n++)
      this.shards.push(
        scene.add
          .image(0, 0, "bytes", n % BYTES.length)
          .setTint(COLORS[n % COLORS.length])
          .setDepth(8.5)
          .setVisible(false),
      );
  }

  /** Shows the circle around x, y filled to `share`; 0 hides it. */
  warn(x: number, y: number, share: number) {
    this.ring.setPosition(x, y).setVisible(share > 0);
    this.disc
      .setPosition(x, y)
      .setScale((share * this.radius) / DUMP.radius)
      .setVisible(share > 0);
  }

  burst(x: number, y: number) {
    this.age = 0;
    this.blast.setPosition(x, y).setFrame(0).setAlpha(flashStrength()).setVisible(true);
    for (let n = 0; n < SHARDS; n++) {
      const angle = ((n + Math.random()) / SHARDS) * Math.PI * 2;
      const speed = SPEED.min + (SPEED.max - SPEED.min) * Math.random();
      this.vx[n] = Math.cos(angle) * speed;
      this.vy[n] = Math.sin(angle) * speed;
      this.shards[n].setPosition(x, y).setAlpha(1).setVisible(true);
    }
  }

  update(ms: number) {
    if (this.age >= SHARD_MS) return;
    this.age += ms;
    const frame = Math.floor((this.age / BLAST_MS) * DUMP_FRAMES);
    if (frame < DUMP_FRAMES) this.blast.setFrame(frame);
    else this.blast.setVisible(false);
    const left = Math.max(0, 1 - this.age / SHARD_MS);
    for (let n = 0; n < SHARDS; n++) {
      const shard = this.shards[n];
      shard.x += (this.vx[n] * left * ms) / 1000;
      shard.y += (this.vy[n] * left * ms) / 1000;
      shard.setAlpha(Math.min(1, left * 2)).setVisible(left > 0);
    }
  }

  /** Whether x, y lies inside the circle last shown. */
  reaches(x: number, y: number) {
    return (this.ring.x - x) ** 2 + (this.ring.y - y) ** 2 <= this.radius ** 2;
  }
}
