import { draw } from "./random";

// The summaries /compact offers: a boost for the rest of the run, 1 of 3 picked per compaction.
export type StackingId = "damage" | "rate" | "area" | "tokens";
export type SummaryId = StackingId | "projectile";

export const SUMMARY_IDS: readonly StackingId[] = ["damage", "rate", "area", "tokens"];

export const NO_SUMMARIES: Record<SummaryId, number> = {
  damage: 0,
  rate: 0,
  area: 0,
  tokens: 0,
  projectile: 0,
};

/** `step` is what the first pick adds; a `cut` lowers its value instead (the rate limit). */
export const SUMMARIES: Record<StackingId, { name: string; text: string; step: number; cut?: boolean }> = {
  damage: { name: "DAMAGE", text: "EVERY SKILL HITS HARDER", step: 0.08 },
  rate: { name: "RATE LIMIT", text: "EVERY SKILL FIRES SOONER", step: 0.06, cut: true },
  area: { name: "AREA", text: "WIDER BLASTS, BLADES, ORBITS AND BEAMS", step: 0.1 },
  tokens: { name: "TOKENS", text: "EVERY TOKEN GIVES MORE XP", step: 0.1 },
};

/** The rare summary, once per run: `chance` per offer until taken; `damage` scales every skill's damage in return. */
export const PROJECTILE = {
  name: "+1 PROJECTILE",
  text: "ONE MORE BEAM, SWIPE, BLAST AND DRONE",
  chance: 0.05,
  damage: 0.85,
} as const;

// Each repeat of a summary adds REPEAT times its last step: a mild diminishing return.
export const REPEAT = 0.9;

/** The total bonus after `n` picks of `id`: step + 0.9 step + 0.81 step + ... */
export const summaryBonus = (id: StackingId, n: number) =>
  (SUMMARIES[id].step * (1 - REPEAT ** n)) / (1 - REPEAT);

/** A summary's total bonus after `n` picks, signed: "+8%", "-6%" for the rate limit, "0%" before any. */
export function summaryPercent(id: StackingId, n: number) {
  const percent = Math.round(summaryBonus(id, n) * 100);
  return percent ? `${SUMMARIES[id].cut ? "-" : "+"}${percent}%` : "0%";
}

/** `count` distinct summaries, +1 PROJECTILE now and then in place of the last until it is `taken`. */
export function summaryOffer(random: () => number, count: number, taken: boolean) {
  const offer: SummaryId[] = [];
  draw([...SUMMARY_IDS], offer, count, random);
  if (!taken && random() < PROJECTILE.chance) offer[count - 1] = "projectile";
  return offer;
}
