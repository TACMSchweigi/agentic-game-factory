import type Phaser from "phaser";
import { BLAST_FRAMES, BLAST_RADIUS } from "../../design/art";

const BLAST_MS = 300;

/** The explosions on screen: a pool of `count`, the oldest giving way. It only draws; its skill deals the damage. */
export class Blasts {
  private readonly sprites: Phaser.GameObjects.Image[] = [];
  private readonly age: Float32Array;
  private readonly frame: Int8Array;
  private next = 0;

  constructor(scene: Phaser.Scene, count: number) {
    this.age = new Float32Array(count).fill(BLAST_MS);
    this.frame = new Int8Array(count);
    for (let b = 0; b < count; b++)
      this.sprites.push(scene.add.image(0, 0, "blast", 0).setDepth(7).setVisible(false));
  }

  show(x: number, y: number, radius: number) {
    const b = this.next;
    this.next = (b + 1) % this.sprites.length;
    this.age[b] = 0;
    this.frame[b] = 0;
    this.sprites[b]
      .setPosition(x, y)
      .setScale(radius / BLAST_RADIUS)
      .setFrame(0)
      .setVisible(true);
  }

  update(ms: number) {
    for (let b = 0; b < this.sprites.length; b++) {
      if (this.age[b] >= BLAST_MS) continue;
      this.age[b] += ms;
      const sprite = this.sprites[b];
      const frame = Math.floor((this.age[b] / BLAST_MS) * BLAST_FRAMES);
      if (frame >= BLAST_FRAMES) sprite.setVisible(false);
      else if (frame !== this.frame[b]) sprite.setFrame((this.frame[b] = frame));
    }
  }
}
