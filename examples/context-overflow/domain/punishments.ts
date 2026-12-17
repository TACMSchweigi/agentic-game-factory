// What a failed wild build costs. One of three at random, so nobody can count on a cheap one and fail on purpose.
import type { EnemyKind } from "./enemies";
import type { Run } from "./run";

export type Punishment = "log" | "burst" | "block";

const PUNISHMENTS: readonly Punishment[] = ["log", "burst", "block"];
// Context a build log takes, in k tokens: so much per failed build, so much at most.
const LOG = { step: 15, max: 30 };
/** The exceptions that burst out of each line in a wrong slot. */
export const BURST: readonly EnemyKind[] = ["npe", "checked", "npe"];
/** How long the pipeline blocks every skill. */
export const BLOCK_MS = 3000;

/** The context the next build log takes, in k tokens: never past LOG.max in all, nor past a full window. */
export const logStep = (run: Run) =>
  Math.max(0, Math.min(LOG.step, LOG.max - run.log, run.maxContext - run.context));

/** One punishment at random; the build log only where it still takes context, so no failure is free. */
export function rollPunishment(run: Run, random: () => number): Punishment {
  const harmful = PUNISHMENTS.filter((id) => id !== "log" || logStep(run) > 0);
  return harmful[Math.floor(random() * harmful.length)];
}
