// A garbage-collection pause: from GC.every ms of run time on, every GC.every ms, every enemy freezes for GC.ms.
export const GC = { every: 90_000, ms: 1500 } as const;

/** Whether run time `ms` falls inside a GC pause. */
export function gcPaused(ms: number) {
  return ms >= GC.every && ms % GC.every < GC.ms;
}
