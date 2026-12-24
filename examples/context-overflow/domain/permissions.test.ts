import { describe, expect, it } from "vitest";
import { NO_RULES } from "./rules";
import { Run } from "./run";
import { type ChoiceId, SKILL_IDS, UPGRADE_IDS } from "./skills";

/** A run with `permissions.md` at `rank` and a level-up's three cards on offer. */
function asking(rank: number) {
  const run = new Run({ ...NO_RULES, permissions: rank });
  run.seed(3);
  run.pending = 1;
  run.offer(run.random);
  return run;
}

/** Every pick that 200 offers of `run` hold. */
function offered(run: Run, fitting = false) {
  const ids = new Set<ChoiceId>();
  for (let k = 0; k < 200; k++) for (const id of run.offer(run.random, fitting)) ids.add(id);
  return ids;
}

describe("permissions.md", () => {
  it("grants 2, 3 and 4 ASK and DENY a run, and none unbought", () => {
    expect([0, 1, 2, 3].map((rank) => asking(rank).permissions.asks)).toEqual([0, 2, 3, 4]);
    expect([0, 1, 2, 3].map((rank) => asking(rank).permissions.denials)).toEqual([0, 2, 3, 4]);
    const run = asking(0);
    const before = [...run.choices];
    expect([run.permissions.ask(run, run.random), run.permissions.deny(run, 0, run.random)]).toEqual([
      false,
      false,
    ]);
    expect(run.choices).toEqual(before);
  });
});

describe("ASK", () => {
  it("deals three cards that were not on offer, twice at rank 1, and spends no level-up", () => {
    const run = asking(1);
    for (const left of [1, 0]) {
      const before = [...run.choices];
      expect(run.permissions.ask(run, run.random)).toBe(true);
      expect(run.choices).toHaveLength(3);
      expect(run.choices.filter((id) => before.includes(id))).toEqual([]);
      expect([run.permissions.asks, run.pending]).toEqual([left, 1]);
    }
    expect(run.permissions.ask(run, run.random)).toBe(false);
  });

  it("fills up with old cards where too few others are left, and is not spent where none is", () => {
    const run = asking(1);
    for (const id of SKILL_IDS) run.ranks[id] = 5;
    Object.assign(run.upgrades, { retrieval: 1, tier: 1, uptime: 1, think: 1 });
    run.offer(run.random);
    const other = (["retrieval", "tier", "uptime", "think"] as const).find((id) => !run.choices.includes(id));
    expect(run.permissions.ask(run, run.random)).toBe(true);
    expect(run.choices).toContain(other);
    expect(new Set(run.choices).size).toBe(3);
    run.upgrades.think = 3;
    run.offer(run.random);
    expect([run.permissions.ask(run, run.random), run.permissions.asks]).toEqual([false, 1]);
  });
});

describe("DENY", () => {
  it("puts a new card in the denied one's place and spends no level-up", () => {
    const run = asking(1);
    const [first, denied, last] = run.choices;
    expect(run.permissions.deny(run, 1, run.random)).toBe(true);
    expect([run.choices[0], run.choices[2]]).toEqual([first, last]);
    expect([first, denied, last]).not.toContain(run.choices[1]);
    expect([run.permissions.denials, run.pending]).toEqual([1, 1]);
  });

  it("keeps the card out of every later level-up, ASK and chest, and keeps the ranks of a skill", () => {
    const run = asking(3);
    run.ranks.grep = 2;
    run.choices.splice(0, 3, "grep", "tier", "uptime");
    run.permissions.deny(run, 0, run.random);
    expect(run.ranks.grep).toBe(2);
    run.permissions.ask(run, run.random);
    expect(run.choices).not.toContain("grep");
    expect(offered(run)).not.toContain("grep");
    expect(offered(run, true)).not.toContain("grep");
  });

  it("leaves fewer cards where no other is left, and never denies the last one", () => {
    const run = asking(3);
    for (const id of SKILL_IDS) run.ranks[id] = 5;
    Object.assign(run.upgrades, { retrieval: 1, tier: 1, think: 3, trycatch: 3 });
    expect(run.offer(run.random)).toHaveLength(2);
    expect(run.permissions.deny(run, 0, run.random)).toBe(true);
    expect(run.choices).toHaveLength(1);
    expect([run.permissions.deny(run, 0, run.random), run.permissions.denials]).toEqual([false, 3]);
  });

  it("is ignored by a chest that it would leave empty", () => {
    const run = asking(3);
    // Only a Bash rank is left besides Higher tier, and it overflows: a chest cannot grant it.
    for (const id of SKILL_IDS) run.ranks[id] = 5;
    run.ranks.bash = 4;
    Object.assign(run.upgrades, { tier: 1, think: 3, trycatch: 3, inference: 20 });
    run.choices.splice(0, 3, "tier", "bash");
    expect(run.permissions.deny(run, 0, run.random)).toBe(true);
    expect([...run.offer(run.random)]).toEqual(["bash"]);
    expect([...run.offer(run.random, true)]).toEqual(["tier"]);
    expect(UPGRADE_IDS.filter((id) => run.upgrades[id])).toHaveLength(4);
  });

  it("is not spent on a denied card that is back because nothing else is left", () => {
    const run = asking(3);
    for (const id of SKILL_IDS) run.ranks[id] = 5;
    Object.assign(run.upgrades, { tier: 1, uptime: 1, think: 3, trycatch: 3 });
    run.permissions.denied.push("tier", "uptime");
    expect([...run.offer(run.random)].sort()).toEqual(["tier", "uptime"]);
    expect([run.permissions.deny(run, 0, run.random), run.permissions.denials]).toEqual([false, 4]);
  });
});
