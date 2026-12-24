import { describe, expect, it } from "vitest";
import { freshSave, parseSave } from "./prs";
import { buy, NO_RULES, price, RULES, ruleBonus } from "./rules";
import { Run } from "./run";

const save = (prs: number) => ({ ...freshSave(), prs });

describe("rule files", () => {
  it("add up their ranks' steps", () => {
    expect(ruleBonus("performance", 0)).toBe(0);
    expect(ruleBonus("performance", 2)).toBeCloseTo(0.15);
    expect(ruleBonus("context", 3)).toBe(40);
  });

  it("cost more with each rank and stop at the top rank", () => {
    expect(price("performance", 0)).toBe(15);
    expect(price("performance", 2)).toBe(40);
    expect(price("retry", RULES.retry.prices.length)).toBeUndefined();
  });

  it("are bought with merged PRs, one rank at a time", () => {
    const s = save(40);
    expect(buy(s, "context")).toBe(true);
    expect(s).toEqual({ prs: 0, rules: { ...NO_RULES, context: 1 } });
  });

  it("are not bought with too few PRs or past the top rank", () => {
    const poor = save(39);
    expect(buy(poor, "context")).toBe(false);
    expect(poor).toEqual(save(39));
    const maxed = { prs: 999, rules: { ...NO_RULES, retry: 2 } };
    expect(buy(maxed, "retry")).toBe(false);
    expect(maxed.prs).toBe(999);
  });
});

describe("a save with rule files", () => {
  it("keeps the ranks bought", () => {
    expect(parseSave('{"prs":3,"rules":{"context":1,"retry":2}}')).toEqual({
      prs: 3,
      rules: { ...NO_RULES, context: 1, retry: 2 },
    });
  });

  it("loads a save from before rule files with none", () => {
    expect(parseSave('{"prs":42}')).toEqual(save(42));
  });

  it("drops a rank that is not a whole number within the rule's ranks", () => {
    expect(parseSave('{"prs":1,"rules":{"context":4,"retry":-1,"review":1.5,"scope":"2","nope":1}}')).toEqual(
      save(1),
    );
  });
});

describe("a run with rule files", () => {
  const rules = {
    ...NO_RULES,
    performance: 1,
    caching: 1,
    review: 3,
    scope: 2,
    critical: 2,
    context: 1,
    retry: 1,
  };

  it("starts with their bonuses", () => {
    const plain = new Run();
    const run = new Run(rules);
    expect(run.maxContext).toBe(120);
    expect(run.speed).toBeCloseTo(plain.speed * 1.1);
    expect(run.pickup).toBeCloseTo(plain.pickup * 1.25);
    expect(run.damageMultiplier).toBeCloseTo(1.15);
    expect(run.area).toBeCloseTo(1.15);
    expect(run.critChance).toBeCloseTo(0.1);
  });

  it("rot and /compact measure against the larger window", () => {
    const run = new Run(rules);
    Object.assign(run.ranks, { grep: 5, edit: 2, bash: 2 });
    // 90k rots in a 100k window, not in a 120k one, and a Bash rank (105k) fits.
    expect(run.context).toBe(90);
    expect(run.rotting).toBe(false);
    expect(run.overflows("bash")).toBe(false);
    run.ranks.bash = 4;
    expect(run.overflows("bash")).toBe(true);
  });

  it("critical.md crits critChance of the time, and without it never rolls", () => {
    const run = new Run(rules);
    run.seed(14);
    let crits = 0;
    for (let n = 0; n < 2000; n++) crits += Number(run.crit());
    expect(crits / 2000).toBeGreaterThan(0.08);
    expect(crits / 2000).toBeLessThan(0.12);
    const plain = new Run();
    plain.random = () => 0;
    expect(plain.crit()).toBe(false);
  });

  it("retry.md revives Hakui once at half HP", () => {
    const run = new Run(rules);
    expect(run.hurt(run.hp)).toBe(true);
    expect(run.crashed).toBe(false);
    expect(run.hp).toBe(run.maxHp / 2);
    expect(run.revives).toBe(0);
    run.tick(10_000);
    run.hurt(run.hp);
    expect(run.crashed).toBe(true);
  });
});
