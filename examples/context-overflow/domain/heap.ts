// An OutOfMemoryError's heap: it eats tokens, heals and swells from them, and dumps the heap every few seconds.

/** Ms, art px and HP. `meals` caps the healing at 300 HP and `sip` at 20 HP/s, so it can always be killed. */
export const LEAK = { reach: 120, sip: 500, meals: 30, heal: 10, swell: 0.3 } as const;
/** Every `every` ms a circle of `radius`, which filled for the last `warn` ms, bursts. */
export const DUMP = { every: 6000, warn: 1200, radius: 90, damage: 20 } as const;
/** The dump's aftershock: with Hakui within `range`, a second circle fills for `warn` ms where Hakui stood at the dump. */
export const AFTERSHOCK = { range: 400, warn: 1000, radius: 60, damage: 20 } as const;

export class Heap {
  /** XP of the tokens it ate, which it leaves when it dies. */
  xp = 0;
  private meals = 0;
  private untilMeal = 0;
  private untilDump: number = DUMP.every;
  // Ms until the aftershock bursts, or 0 without one.
  private untilShock = 0;

  reset() {
    this.xp = this.meals = this.untilMeal = this.untilShock = 0;
    this.untilDump = DUMP.every;
  }

  /** Advances by `ms`; whether the heap dump bursts now. */
  tick(ms: number) {
    this.untilMeal -= ms;
    this.untilDump -= ms;
    if (this.untilDump > 0) return false;
    this.untilDump += DUMP.every;
    return true;
  }

  /** Starts an aftershock. */
  shock() {
    this.untilShock = AFTERSHOCK.warn;
  }

  /** Advances the aftershock by `ms`; whether it bursts now. */
  tickShock(ms: number) {
    if (!this.untilShock) return false;
    this.untilShock = Math.max(0, this.untilShock - ms);
    return this.untilShock === 0;
  }

  /** How full the aftershock's circle is, 0 (none) to 1. */
  get shockWarning() {
    return this.untilShock ? Math.max(0.01, 1 - this.untilShock / AFTERSHOCK.warn) : 0;
  }

  get hungry() {
    return this.meals < LEAK.meals && this.untilMeal <= 0;
  }

  eat(xp: number) {
    this.xp += xp;
    this.meals++;
    this.untilMeal = LEAK.sip;
  }

  /** How much bigger it shows: 1 with nothing eaten. */
  get scale() {
    return 1 + (LEAK.swell * this.meals) / LEAK.meals;
  }

  /** How full the warning circle is, 0 (none) to 1. */
  get warning() {
    return Math.max(0, 1 - this.untilDump / DUMP.warn);
  }
}
