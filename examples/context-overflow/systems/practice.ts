import type { EliteKind } from "../domain/elites";
import { MERGES } from "../domain/compaction";
import { ENEMIES, type EnemyKind } from "../domain/enemies";
import type { Run } from "../domain/run";
import { type ChoiceId, MAX_RANK, type SkillId } from "../domain/skills";

const KINDS = ["mild", "wild", "soe", "oom", "runtime", "checked", "factory", "ioob", "classcast"] as const;

const asked = import.meta.env.DEV ? new URLSearchParams(location.search).get("practice") : null;

// The merged skill asked for: the two skills it replaces.
const PAIR = asked === null ? undefined : MERGES[asked as SkillId];

/** Any `?practice` opens on the run instead of the title. */
export const PRACTISING = asked !== null;

/**
 * The dev server's `?practice`: no enemies, and the build site opens at once; `?practice=wild` opens the wild one, with
 * an artifact to upgrade; `?practice=soe` and `?practice=oom` send only that elite, again and again, to a Hakui with the
 * picks of a run in which it first comes; `?practice=runtime`, `checked`, `factory`, `ioob` (firing volleys) and
 * `classcast` send one of that kind at a Hakui without skills; `?practice=projectile` starts a normal run with every skill and +1 PROJECTILE,
 * `?practice=sed`, or another merged skill, one with the two skills it merges at rank 5, for the next new skill to merge.
 * `?practice=upgrades` one with LONG THINK, HOT PATH and TRY/CATCH.
 * `?practice=permissions` one with permissions.md at its top rank.
 * A built game drops it, as such a run would earn merged PRs for nothing.
 */
export const PRACTICE =
  asked === null || asked === "projectile" || asked === "upgrades" || asked === "permissions" || PAIR
    ? undefined
    : (KINDS.find((kind) => kind === asked) ?? "mild");
/** The enemy to practise against. */
export const PRACTICE_ENEMY = PRACTICE === "mild" || PRACTICE === "wild" ? undefined : PRACTICE;

// The level-ups of a run at 2:30 and at 5:30: three bots were at level 7 to 10 and 13 to 22 then. Below 80k context, so
// no shot goes astray.
const PICKS: Partial<Record<EnemyKind, readonly ChoiceId[]>> = {
  soe: ["grep", "grep", "edit", "edit", "bash", "inference", "tier"],
  oom: [
    ...(["grep", "grep", "grep", "edit", "edit", "edit", "bash"] as const),
    ...(["inference", "inference", "tier", "tier", "uptime", "uptime", "retrieval"] as const),
  ],
} satisfies Record<EliteKind, readonly ChoiceId[]>;

/** Sets `run` up for what `?practice` asks for. */
export function prepare(run: Run) {
  if (asked === "projectile") {
    Object.assign(run.ranks, { grep: 2, edit: 2, bash: 1, subagent: 1 });
    run.summaries.projectile = 1;
  }
  if (asked === "upgrades") Object.assign(run.upgrades, { inference: 2, think: 2, hotpath: 2, trycatch: 1 });
  if (asked === "permissions") run.permissions.asks = run.permissions.denials = 4;
  if (PAIR) for (const id of PAIR) run.ranks[id] = MAX_RANK;
  if (!PRACTICE_ENEMY) return;
  const picks = PICKS[PRACTICE_ENEMY];
  if (picks) {
    for (const id of picks) run.grant(id);
    run.level += picks.length;
  } else {
    run.ranks.grep = 0;
    run.ms = (ENEMIES[PRACTICE_ENEMY].ranged?.volley ?? 0) * 1000;
  }
}
