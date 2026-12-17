import { contextAt, MAX_RANK, SKILL_IDS, type SkillId } from "./skills";

/** What the rules below read and change of a run. */
type Compacting = {
  readonly ranks: Record<SkillId, number>;
  readonly held: SkillId | undefined;
  merged: boolean;
  rankOf(id: SkillId): number;
};

/** The two skills that /compact merges into SED once both are at their top rank; SED then replaces them for the run. */
export const MERGED: readonly SkillId[] = ["grep", "edit"];

/** Whether /compact offers the merge now, the held pick counted. */
export const mergeable = (run: Compacting) =>
  !run.merged && MERGED.every((id) => run.rankOf(id) === MAX_RANK);

/** Whether skill `id` has a rank left to offer: SED only after the merge, what it replaced only before. */
export function obtainable(run: Compacting, id: SkillId) {
  if (run.ranks[id] >= MAX_RANK) return false;
  return id === "sed" ? run.merged : !(run.merged && MERGED.includes(id));
}

/**
 * The `count` skills /compact offers: SED first where Grep and Edit can merge, then the owned skills taking the most
 * context, most first, the held pick counted.
 */
export function compactionOffer(run: Compacting, count: number): SkillId[] {
  const taken = (id: SkillId) => contextAt(id, run.rankOf(id));
  const owned = SKILL_IDS.filter((id) => run.ranks[id] > 0).sort((a, b) => taken(b) - taken(a));
  return [...(mergeable(run) ? (["sed"] as const) : []), ...owned].slice(0, count);
}

/** Halves `skill`'s ranks, rounded down, or merges Grep and Edit into it; true when that used the held pick up. */
export function compactSkill(run: Compacting, skill: SkillId) {
  const merges = skill === "sed" && mergeable(run);
  const used = run.held !== undefined && (merges ? MERGED.includes(run.held) : run.held === skill);
  if (merges) {
    for (const id of MERGED) run.ranks[id] = 0;
    run.ranks.sed = 1;
    run.merged = true;
  } else run.ranks[skill] = Math.floor(run.rankOf(skill) / 2);
  return used;
}
