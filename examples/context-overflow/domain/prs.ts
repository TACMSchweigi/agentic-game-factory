// Merged PRs: the currency a run earns at its crash, kept between runs. A 5-minute run earns about 7, a full
// 30-minute run about 70.
import { NO_RULES, parseRules, type RuleRanks } from "./rules";

const KILLS_PER_PR = 500;
const EXIT_BONUS = 10;

/** What lasts between runs: the merged PRs not yet spent and the rule files bought. */
export type Save = { prs: number; rules: RuleRanks };

/** PRs a run earns: 1 per full minute survived, 1 per KILLS_PER_PR kills, EXIT_BONUS more when System.exit ended it. */
export function earnedPrs(seconds: number, kills: number, exited: boolean) {
  return Math.floor(seconds / 60) + Math.floor(kills / KILLS_PER_PR) + (exited ? EXIT_BONUS : 0);
}

export const freshSave = (): Save => ({ prs: 0, rules: { ...NO_RULES } });

/** The save in `text`; a missing or corrupt one starts fresh, and a save from before rule files owns none. */
export function parseSave(text: string | null): Save {
  try {
    const save = JSON.parse(text ?? "") as Partial<Record<keyof Save, unknown>> | null;
    const prs = save?.prs;
    if (typeof prs === "number" && Number.isSafeInteger(prs) && prs >= 0)
      return { prs, rules: parseRules(save?.rules) };
  } catch {
    // corrupt: a fresh start
  }
  return freshSave();
}
