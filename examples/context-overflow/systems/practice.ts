import type { EliteKind } from "../domain/elites";
import { ENEMIES } from "../domain/enemies";
import type { Run } from "../domain/run";
import type { ChoiceId } from "../domain/skills";

const KINDS = ["mild", "wild", "soe", "oom", "ioob"] as const;

const asked = import.meta.env.DEV ? new URLSearchParams(location.search).get("practice") : null;

/** Any `?practice` opens on the run instead of the title. */
export const PRACTISING = asked !== null;

/**
 * The dev server's `?practice`: no enemies, and the build site opens at once; `?practice=wild` opens the wild one, with
 * an artifact to upgrade; `?practice=soe` and `?practice=oom` send only that elite, again and again, to a Hakui with the
 * picks of a run in which it first comes; `?practice=ioob` sends one IndexOutOfBoundsException that fires volleys at a
 * Hakui without skills; `?practice=projectile` starts a normal run with every skill and +1 PROJECTILE,
 * `?practice=sed` one with Grep 5 and Edit 5, which the next new skill merges.
 * A built game drops it, as such a run would earn merged PRs for nothing.
 */
export const PRACTICE =
  asked === null || asked === "projectile" || asked === "sed"
    ? undefined
    : (KINDS.find((kind) => kind === asked) ?? "mild");
/** The enemy to practise against. */
export const PRACTICE_ENEMY = PRACTICE === "mild" || PRACTICE === "wild" ? undefined : PRACTICE;

// The level-ups of a run at 2:30 and at 5:30: three bots were at level 7 to 10 and 13 to 22 then. Below 80k context, so
// no shot goes astray.
const PICKS: Record<EliteKind, readonly ChoiceId[]> = {
  soe: ["grep", "grep", "edit", "edit", "bash", "inference", "tier"],
  oom: [
    ...(["grep", "grep", "grep", "edit", "edit", "edit", "bash"] as const),
    ...(["inference", "inference", "tier", "tier", "uptime", "uptime", "retrieval"] as const),
  ],
};

/** Sets `run` up for what `?practice` asks for. */
export function prepare(run: Run) {
  if (asked === "projectile") {
    Object.assign(run.ranks, { grep: 2, edit: 2, bash: 1, subagent: 1 });
    run.summaries.projectile = 1;
  }
  if (asked === "sed") Object.assign(run.ranks, { grep: 5, edit: 5 });
  if (PRACTICE_ENEMY === "ioob") {
    run.ranks.grep = 0;
    run.ms = ENEMIES.ioob.ranged!.volley! * 1000;
  } else if (PRACTICE_ENEMY) {
    for (const id of PICKS[PRACTICE_ENEMY]) run.grant(id);
    run.level += PICKS[PRACTICE_ENEMY].length;
  }
}
