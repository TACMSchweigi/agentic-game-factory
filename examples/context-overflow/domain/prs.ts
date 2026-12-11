// Merged PRs: the currency a run earns at its crash, kept between runs. A 5-minute run earns about 7, a full
// 30-minute run about 70.
const KILLS_PER_PR = 500;
const EXIT_BONUS = 10;

/** What lasts between runs. */
export type Save = { prs: number };

/** PRs a run earns: 1 per full minute survived, 1 per KILLS_PER_PR kills, EXIT_BONUS more when System.exit ended it. */
export function earnedPrs(seconds: number, kills: number, exited: boolean) {
  return Math.floor(seconds / 60) + Math.floor(kills / KILLS_PER_PR) + (exited ? EXIT_BONUS : 0);
}

/** The save in `text`; a missing or corrupt one starts fresh. */
export function parseSave(text: string | null): Save {
  try {
    const prs: unknown = (JSON.parse(text ?? "") as Partial<Save> | null)?.prs;
    if (typeof prs === "number" && Number.isSafeInteger(prs) && prs >= 0) return { prs };
  } catch {
    // corrupt: a fresh start
  }
  return { prs: 0 };
}
