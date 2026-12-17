// A StackOverflowError's recursive charge: round n dashes n times; after the last round the stack overflows.

/**
 * Ms of each phase and px of a dash; `aim` shows the first dash of a round, `again` each one after it. A dash runs at
 * 250 px/s, so Hakui at 110 px/s can leave the lanes of several copies at once.
 */
export const CHARGE = {
  walk: 2000,
  aim: 600,
  again: 350,
  dash: 800,
  px: 200,
  rounds: 4,
  dazed: 2500,
} as const;

export class Charge {
  phase: "walk" | "aim" | "dash" | "dazed" = "walk";
  round = 1;
  /** Ms left of the phase, of `length` in all. */
  left: number = CHARGE.walk;
  length: number = CHARGE.walk;
  /** The dash's direction, fixed when it starts to aim. */
  dx = 1;
  dy = 0;
  private dashes = 0;

  /** Starts over at round 1, after `delay` ms more of walking. */
  reset(delay: number) {
    this.round = 1;
    this.enter("walk", CHARGE.walk + delay);
  }

  /** Advances by `ms` with Hakui toX, toY away; the px it dashes along dx, dy in that time. */
  tick(ms: number, toX: number, toY: number) {
    const px = this.phase === "dash" ? (CHARGE.px * Math.min(ms, this.left)) / CHARGE.dash : 0;
    this.left -= ms;
    if (this.left <= 0) this.next(toX, toY);
    return px;
  }

  private next(toX: number, toY: number) {
    if (this.phase === "walk") {
      this.dashes = this.round;
      this.aim(CHARGE.aim, toX, toY);
    } else if (this.phase === "aim") this.enter("dash", CHARGE.dash);
    else if (this.phase === "dazed") this.reset(0);
    else if (--this.dashes > 0) this.aim(CHARGE.again, toX, toY);
    else if (this.round === CHARGE.rounds) this.enter("dazed", CHARGE.dazed);
    else {
      this.round++;
      this.enter("walk", CHARGE.walk);
    }
  }

  private aim(ms: number, toX: number, toY: number) {
    const length = Math.hypot(toX, toY);
    this.dx = length ? toX / length : 1;
    this.dy = length ? toY / length : 0;
    this.enter("aim", ms);
  }

  private enter(phase: Charge["phase"], ms: number) {
    this.phase = phase;
    this.left = this.length = ms;
  }
}
