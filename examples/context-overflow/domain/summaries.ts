// The summaries /compact offers: a boost for the rest of the run, 1 of 3 picked per compaction.
export type SummaryId = "damage" | "rate" | "area" | "tokens";

export const SUMMARY_IDS: readonly SummaryId[] = ["damage", "rate", "area", "tokens"];

/** `step` is what the first pick adds; a `cut` lowers its value instead (the rate limit). */
export const SUMMARIES: Record<SummaryId, { name: string; text: string; step: number; cut?: boolean }> = {
  damage: { name: "DAMAGE", text: "EVERY SKILL HITS HARDER", step: 0.08 },
  rate: { name: "RATE LIMIT", text: "EVERY SKILL FIRES SOONER", step: 0.06, cut: true },
  area: { name: "AREA", text: "WIDER BLASTS, BLADES, ORBITS AND BEAMS", step: 0.1 },
  tokens: { name: "TOKENS", text: "EVERY TOKEN GIVES MORE XP", step: 0.1 },
};

// Each repeat of a summary adds REPEAT times its last step: a mild diminishing return.
export const REPEAT = 0.9;

/** The total bonus after `n` picks of `id`: step + 0.9 step + 0.81 step + ... */
export const summaryBonus = (id: SummaryId, n: number) =>
  (SUMMARIES[id].step * (1 - REPEAT ** n)) / (1 - REPEAT);

/** A summary's total bonus after `n` picks, signed: "+8%", "-6%" for the rate limit, "0%" before any. */
export function summaryPercent(id: SummaryId, n: number) {
  const percent = Math.round(summaryBonus(id, n) * 100);
  return percent ? `${SUMMARIES[id].cut ? "-" : "+"}${percent}%` : "0%";
}
