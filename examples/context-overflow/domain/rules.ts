// Rule files: permanent bonuses bought between runs with merged PRs, one rank at a time. Each rank costs more and
// adds no more than the one before. Rank 1 of all eight costs 200 PRs, about 9 runs of 10 to 15 minutes; every rank
// costs 955.
export const RULE_IDS = [
  "performance",
  "caching",
  "review",
  "scope",
  "critical",
  "context",
  "retry",
  "permissions",
] as const;
export type RuleId = (typeof RULE_IDS)[number];
/** The rank bought of each rule file, 0 for one not bought. */
export type RuleRanks = Record<RuleId, number>;

/** A rule file: what one rank adds (`steps[r]` for rank r + 1, a fraction shown in `%`, k tokens or a count) and costs. */
export type Rule = {
  file: string;
  text: string;
  unit: "%" | "K" | "";
  steps: readonly number[];
  prices: readonly number[];
};

export const RULES: Record<RuleId, Rule> = {
  performance: {
    file: "performance.md",
    text: "MOVE SPEED",
    unit: "%",
    steps: [0.1, 0.05, 0.05],
    prices: [15, 25, 40],
  },
  caching: {
    file: "caching.md",
    text: "PICKUP RADIUS",
    unit: "%",
    steps: [0.25, 0.15, 0.1],
    prices: [15, 25, 40],
  },
  review: { file: "review.md", text: "DAMAGE", unit: "%", steps: [0.05, 0.05, 0.05], prices: [20, 35, 55] },
  scope: { file: "scope.md", text: "AREA", unit: "%", steps: [0.1, 0.05, 0.05], prices: [20, 35, 55] },
  critical: {
    file: "critical.md",
    text: "CRIT, 2X DAMAGE",
    unit: "%",
    steps: [0.05, 0.05, 0.05],
    prices: [20, 35, 55],
  },
  context: {
    file: "context.md",
    text: "CONTEXT WINDOW",
    unit: "K",
    steps: [20, 10, 10],
    prices: [40, 60, 90],
  },
  retry: { file: "retry.md", text: "REVIVE AT HALF HP", unit: "", steps: [1, 1], prices: [40, 80] },
  permissions: {
    file: "permissions.md",
    text: "ASK AND DENY",
    unit: "",
    steps: [2, 1, 1],
    prices: [30, 50, 75],
  },
};

export const NO_RULES: Readonly<RuleRanks> = Object.fromEntries(RULE_IDS.map((id) => [id, 0])) as RuleRanks;

/** What `rank` ranks of rule `id` add together. */
export function ruleBonus(id: RuleId, rank: number) {
  let sum = 0;
  for (let r = 0; r < rank; r++) sum += RULES[id].steps[r];
  return sum;
}

/** The price of the rank after `rank`; undefined at the top rank. */
export const price = (id: RuleId, rank: number): number | undefined => RULES[id].prices[rank];

/** Buys the next rank of `id` from `save.prs`; false, changing nothing, at the top rank or with too few PRs. */
export function buy(save: { prs: number; rules: RuleRanks }, id: RuleId) {
  const cost = price(id, save.rules[id]);
  if (cost === undefined || save.prs < cost) return false;
  save.prs -= cost;
  save.rules[id]++;
  return true;
}

/** The ranks in `value`, a parsed save's `rules`; a rank that is not a whole number within its rule's ranks is 0. */
export function parseRules(value: unknown): RuleRanks {
  const ranks = { ...NO_RULES };
  if (typeof value !== "object" || value === null) return ranks;
  for (const id of RULE_IDS) {
    const rank: unknown = (value as Partial<Record<RuleId, unknown>>)[id];
    if (typeof rank === "number" && Number.isInteger(rank) && rank >= 0 && rank <= RULES[id].prices.length)
      ranks[id] = rank;
  }
  return ranks;
}
