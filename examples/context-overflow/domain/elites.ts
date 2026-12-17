// Elites: Java Errors that walk in alone among the exceptions and leave a RELEASE chest.

export type EliteKind = "soe" | "oom";

/** Ms from the start, or from the last elite's end, to the next one. */
export const ELITE_GAP = { min: 120_000, max: 180_000 } as const;
/** OutOfMemoryErrors come from this run time on, in seconds. */
export const OOM_FROM = 300;

/** Times the elites: the spawner ticks it only while none is alive. */
export class EliteTimer {
  private left = 0;

  constructor(random: () => number) {
    this.restart(random);
  }

  /** Counts down `ms`; whether an elite is due, which it stays until restart(). */
  tick(ms: number) {
    this.left = Math.max(0, this.left - ms);
    return this.left === 0;
  }

  restart(random: () => number) {
    this.left = ELITE_GAP.min + (ELITE_GAP.max - ELITE_GAP.min) * random();
  }
}

/** The elite that comes at run time `seconds`, for a roll in [0, 1). */
export const eliteKind = (seconds: number, roll: number): EliteKind =>
  seconds >= OOM_FROM && roll < 0.5 ? "oom" : "soe";
