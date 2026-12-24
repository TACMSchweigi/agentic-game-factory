import { contextAt, MAX_RANK, SKILL_IDS, type SkillId } from "./skills";

/** What the rules below read and change of a run. */
type Compacting = {
  readonly ranks: Record<SkillId, number>;
  readonly held: SkillId | undefined;
  readonly merged: SkillId[];
  rankOf(id: SkillId): number;
};

/**
 * The skills that /compact merges two others into once both are at their top rank; a merged skill then replaces the two
 * for the run. Not every pair merges: which ones do is for the player to find out.
 */
export const MERGES: Partial<Record<SkillId, readonly [SkillId, SkillId]>> = {
  sed: ["grep", "edit"],
  xargs: ["grep", "bash"],
};

/** The two skills /compact can merge into `id` now, the held pick counted, or undefined. */
export function mergeInto(run: Compacting, id: SkillId) {
  const pair = MERGES[id];
  return pair?.every((from) => run.rankOf(from) === MAX_RANK) ? pair : undefined;
}

/** Whether skill `id` has a rank left to offer: a merged skill only after its merge, what it replaced only before. */
export function obtainable(run: Compacting, id: SkillId) {
  if (run.ranks[id] >= MAX_RANK) return false;
  return MERGES[id] ? run.merged.includes(id) : !run.merged.some((into) => MERGES[into]?.includes(id));
}

/**
 * The `count` skills /compact offers: first those that two others can merge into, then the owned skills taking the most
 * context, most first, the held pick counted.
 */
export function compactionOffer(run: Compacting, count: number): SkillId[] {
  const taken = (id: SkillId) => contextAt(id, run.rankOf(id));
  const owned = SKILL_IDS.filter((id) => run.ranks[id] > 0).sort((a, b) => taken(b) - taken(a));
  return [...SKILL_IDS.filter((id) => mergeInto(run, id)), ...owned].slice(0, count);
}

/** Halves `skill`'s ranks, rounded down, or merges two others into it; true when that used the held pick up. */
export function compactSkill(run: Compacting, skill: SkillId) {
  const from = mergeInto(run, skill);
  const used = run.held !== undefined && (from ? from.includes(run.held) : run.held === skill);
  if (from) {
    for (const id of from) run.ranks[id] = 0;
    run.ranks[skill] = 1;
    run.merged.push(skill);
  } else run.ranks[skill] = Math.floor(run.rankOf(skill) / 2);
  return used;
}
