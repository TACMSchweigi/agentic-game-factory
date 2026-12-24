/**
 * A RuntimeException's dive: within `range` px of Hakui it hovers with folded wings for `fold` ms, then flies `px`
 * straight in `ms`, then flies as usual for at least `rest` ms. 250 px/s, as a StackOverflowError's dash; warning and
 * dive together average 147 px/s against the 140 it flies.
 */
export const DIVE = { range: 70, fold: 350, px: 125, ms: 500, rest: 2000 } as const;

export class Dive {
  phase: "fly" | "fold" | "dive" = "fly";
  /** Ms left of the phase; while it flies, until it may dive again. */
  left = 0;
  /** The dive's direction, fixed when the wings fold. */
  angle = 0;

  reset() {
    this.enter("fly", 0);
  }

  /** Advances by `ms` with Hakui toX, toY away; the px it dives along `angle` in that time. */
  tick(ms: number, toX: number, toY: number) {
    if (!ms) return 0;
    const px = this.phase === "dive" ? (DIVE.px * Math.min(ms, this.left)) / DIVE.ms : 0;
    this.left = Math.max(0, this.left - ms);
    if (this.left) return px;
    if (this.phase === "fold") this.enter("dive", DIVE.ms);
    else if (this.phase === "dive") this.enter("fly", DIVE.rest);
    else this.fold(toX, toY);
    return px;
  }

  private fold(toX: number, toY: number) {
    if (Math.hypot(toX, toY) > DIVE.range) return;
    this.angle = Math.atan2(toY, toX);
    this.enter("fold", DIVE.fold);
  }

  private enter(phase: Dive["phase"], ms: number) {
    this.phase = phase;
    this.left = ms;
  }
}
