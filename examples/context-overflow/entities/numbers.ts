import type Phaser from "phaser";
import { DIGIT_W } from "../design/art";
import { TINT } from "../design/tokens";
import { settings } from "../systems/settings";

const NUMBERS = 150;
const DIGITS = 3;
// As in Vampire Survivors: a number pops up over the hit, drifts up a little and fades within half a second.
const LIFE_MS = 500;
const RISE = 14;
// Numbers on stacked enemies would print over each other: each starts up to 3 px off the hit, either way.
const JITTER = 6;

/** Damage numbers in the world: a pool of NUMBERS, each up to DIGITS digit images from the "digits" texture. */
export class DamageNumbers {
  private readonly digits: Phaser.GameObjects.Image[] = [];
  private readonly age = new Float32Array(NUMBERS);
  private readonly x = new Float32Array(NUMBERS);
  private readonly y = new Float32Array(NUMBERS);
  private readonly width = new Uint8Array(NUMBERS);
  private next = 0;

  constructor(scene: Phaser.Scene) {
    for (let n = 0; n < NUMBERS * DIGITS; n++)
      this.digits.push(scene.add.image(0, 0, "digits", 0).setOrigin(0).setDepth(20).setVisible(false));
    this.age.fill(LIFE_MS);
  }

  /** Shows `amount`, rounded, over x, y, amber for a crit, reusing the oldest number when all are showing. */
  show(x: number, y: number, amount: number, crit: boolean) {
    if (!settings.numbers) return;
    const n = this.next;
    this.next = (n + 1) % NUMBERS;
    let value = Math.min(999, Math.max(1, Math.round(amount)));
    const width = value >= 100 ? 3 : value >= 10 ? 2 : 1;
    this.age[n] = 0;
    // Neighbouring digits share their 1 px outline column; the number's top sits over the enemy's head.
    this.x[n] = Math.round(x + (Math.random() - 0.5) * JITTER - (width * (DIGIT_W - 1) + 1) / 2);
    this.y[n] = Math.round(y - 14 + (Math.random() - 0.5) * JITTER);
    this.width[n] = width;
    for (let d = DIGITS - 1; d >= 0; d--) {
      const image = this.digits[n * DIGITS + d];
      const shown = d < width;
      image.setVisible(shown);
      if (!shown) continue;
      image
        .setFrame(value % 10)
        .setAlpha(1)
        .setTint(crit ? TINT.spark : TINT.white);
      value = Math.floor(value / 10);
    }
    this.place(n, 0);
  }

  update(ms: number) {
    for (let n = 0; n < NUMBERS; n++) {
      if (this.age[n] >= LIFE_MS) continue;
      this.age[n] += ms;
      const t = Math.min(1, this.age[n] / LIFE_MS);
      if (t >= 1) {
        for (let d = 0; d < DIGITS; d++) this.digits[n * DIGITS + d].setVisible(false);
        continue;
      }
      this.place(n, t);
    }
  }

  /** Puts number n's digits at its spot, risen and faded by t (0 to 1); its fade starts halfway. */
  private place(n: number, t: number) {
    const y = Math.round(this.y[n] - RISE * (1 - (1 - t) ** 2));
    const alpha = t < 0.5 ? 1 : 2 - 2 * t;
    for (let d = 0; d < this.width[n]; d++)
      this.digits[n * DIGITS + d].setPosition(this.x[n] + d * (DIGIT_W - 1), y).setAlpha(alpha);
  }
}
