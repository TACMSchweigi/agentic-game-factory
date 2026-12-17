import type { EliteKind } from "../domain/elites";
import type { Run } from "../domain/run";
import type { ChoiceId } from "../domain/skills";

const KINDS = ["mild", "wild", "soe", "oom"] as const;

const asked = import.meta.env.DEV ? new URLSearchParams(location.search).get("practice") : null;

/**
 * The dev server's `?practice`: no enemies, and the build site opens at once; `?practice=wild` opens the wild one, with
 * an artifact to upgrade; `?practice=soe` and `?practice=oom` send only that elite, again and again, to a Hakui with the
 * picks of a run in which it first comes; `?practice=projectile` starts a normal run with every skill and +1 PROJECTILE,
 * `?practice=sed` one with Grep 5 and Edit 5, which the next new skill merges.
 * A built game drops it, as such a run would earn merged PRs for nothing.
 */
export const PRACTICE =
  asked === null || asked === "projectile" || asked === "sed"
    ? undefined
    : (KINDS.find((kind) => kind === asked) ?? "mild");
/** The elite to practise against. */
export const PRACTICE_ELITE = PRACTICE === "soe" || PRACTICE === "oom" ? PRACTICE : undefined;

// The level-ups of a run at 2:30 and at 5:30: three bots were at level 7 to 10 and 13 to 22 then. Below 80k context, so
// no shot goes astray.
const PICKS: Record<EliteKind, readonly ChoiceId[]> = {
  soe: ["grep", "grep", "edit", "edit", "bash", "inference", "tier"],
  oom: [
    ...(["grep", "grep", "grep", "edit", "edit", "edit", "bash"] as const),
    ...(["inference", "inference", "tier", "tier", "uptime", "uptime", "retrieval"] as const),
  ],
};

/** Gives `run` the picks for the elite to practise against, for +1 PROJECTILE, or for the merge. */
export function prepare(run: Run) {
  if (asked === "projectile") {
    Object.assign(run.ranks, { grep: 2, edit: 2, bash: 1, subagent: 1 });
    run.summaries.projectile = 1;
  }
  if (asked === "sed") Object.assign(run.ranks, { grep: 5, edit: 5 });
  if (!PRACTICE_ELITE) return;
  for (const id of PICKS[PRACTICE_ELITE]) run.grant(id);
  run.level += PICKS[PRACTICE_ELITE].length;
}
