import { obtainable } from "./compaction";
import { type ChoiceId, SKILL_IDS, UPGRADE_IDS, type UpgradeId, UPGRADES } from "./skills";
import { hotPathAt } from "./upgrades";

/** pom.xml: the kinds of upgrade a run holds at most. */
export const MAX_KINDS = 4;

/** The cards a level-up offers. */
export const CHOICES = 3;

/** What the pool reads of a run. */
export type Offering = Parameters<typeof obtainable>[0] & {
  readonly upgrades: Readonly<Record<UpgradeId, number>>;
  readonly speed: number;
  readonly permissions: { readonly denied: readonly ChoiceId[] };
  speedWith(n: number): number;
  overflows(id: ChoiceId): boolean;
};

/** How many kinds of upgrade the run holds. */
export const kindsOf = (upgrades: Offering["upgrades"]) => UPGRADE_IDS.filter((id) => upgrades[id]).length;

/** Whether one more pick of upgrade `id` is allowed and changes anything now. */
function takeable(run: Offering, id: UpgradeId) {
  const n = run.upgrades[id];
  if (n >= (UPGRADES[id].max ?? Infinity) || (!n && kindsOf(run.upgrades) >= MAX_KINDS)) return false;
  if (id === "inference") return Math.round(run.speedWith(n + 1)) > Math.round(run.speed);
  // As its card shows it, in whole percent.
  const bonus = (picks: number) => Math.round(100 * hotPathAt(picks, run.speed));
  return id !== "hotpath" || bonus(n + 1) > bonus(n);
}

/**
 * Everything a level-up may offer; with `fitting`, a chest's, no skill rank that would overflow the context window.
 * Denied picks stay out, unless nothing else is left: a chest must have something to grant.
 */
export function pool(run: Offering, fitting: boolean): ChoiceId[] {
  const all = [
    ...SKILL_IDS.filter((id) => obtainable(run, id) && !(fitting && run.overflows(id))),
    ...UPGRADE_IDS.filter((id) => takeable(run, id)),
  ];
  const allowed = all.filter((id) => !run.permissions.denied.includes(id));
  return allowed.length ? allowed : all;
}
