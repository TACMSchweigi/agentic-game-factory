import { EXIT_AT } from "./run";

// A garbage-collection pause: every enemy freezes for GC.ms. The first comes at GC.every ms of run time, the next ones
// GC.every ms apart, shrinking to GC.fastest from GC.shrinkFrom to GC.shrinkTo ms; from GC.fullFrom on, every
// GC.fullEvery-th pause is a full GC that lasts GC.fullMs and heals every enemy.
export const GC = {
  every: 90_000,
  fastest: 60_000,
  shrinkFrom: 300_000,
  shrinkTo: 900_000,
  ms: 1500,
  fullFrom: 600_000,
  fullEvery: 3,
  fullMs: 3000,
} as const;

export type GcPause = { readonly at: number; readonly ms: number; readonly full: boolean };

function gap(at: number) {
  const late = Math.min(1, Math.max(0, (at - GC.shrinkFrom) / (GC.shrinkTo - GC.shrinkFrom)));
  return Math.round(GC.every - (GC.every - GC.fastest) * late);
}

function schedule() {
  const pauses: GcPause[] = [];
  let late = 0;
  for (let at = GC.every; at <= EXIT_AT * 1000; at += gap(at)) {
    const full = at >= GC.fullFrom && ++late % GC.fullEvery === 0;
    pauses.push({ at, ms: full ? GC.fullMs : GC.ms, full });
  }
  return pauses;
}

/** Every GC pause of a run, in order. */
export const GC_PAUSES: readonly GcPause[] = schedule();

/** The pause run time `ms` falls inside, if any. */
export function gcPause(ms: number) {
  for (let i = 0; i < GC_PAUSES.length && GC_PAUSES[i].at <= ms; i++)
    if (ms < GC_PAUSES[i].at + GC_PAUSES[i].ms) return GC_PAUSES[i];
  return undefined;
}
