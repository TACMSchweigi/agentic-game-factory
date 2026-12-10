import { describe, expect, it } from "vitest";
import { INVULNERABLE_MS, Run, START, xpToNext } from "./run";
import { SKILLS } from "./skills";

describe("Run", () => {
  it("hurts once per invulnerability window and crashes at 0 HP", () => {
    const run = new Run();
    expect(run.hurt(10)).toBe(true);
    expect(run.hurt(10)).toBe(false);
    run.tick(INVULNERABLE_MS);
    expect(run.hurt(START.hp)).toBe(true);
    expect([run.hp, run.crashed]).toEqual([0, true]);
    run.tick(INVULNERABLE_MS);
    expect(run.hurt(1)).toBe(false);
  });

  it("turns each full XP bar into one pending level-up and keeps the rest", () => {
    const run = new Run();
    expect(run.collect(xpToNext(1) - 1)).toBe(false);
    expect(run.collect(1 + xpToNext(2) + 2)).toBe(true);
    expect([run.level, run.pending, run.xp]).toEqual([3, 2, 2]);
  });

  it("offers three distinct choices and leaves out skills at their top rank", () => {
    const run = new Run();
    run.ranks.grep = 5;
    for (let seed = 0; seed < 50; seed++) {
      const choices = run.offer(() => (seed * 0.137) % 1);
      expect(new Set(choices).size).toBe(3);
      expect(choices).not.toContain("grep");
    }
  });

  it("applies a chosen skill rank or upgrade and spends the level-up", () => {
    const run = new Run();
    run.collect(xpToNext(1));
    run.choices.push("edit", "uptime", "tier");
    expect(run.choose(0)).toBe("edit");
    expect([run.ranks.edit, run.pending]).toEqual([1, 0]);
    run.hurt(40);
    run.choices.push("uptime");
    run.choose(0);
    expect([run.maxHp, run.hp]).toEqual([START.hp + 20, START.hp - 40 + 30]);
  });

  it("scales speed, pickup radius, rate limit and damage with upgrades and ranks", () => {
    const run = new Run();
    Object.assign(run.upgrades, { inference: 1, retrieval: 1, tier: 2 });
    run.ranks.grep = 2;
    expect(run.speed).toBeCloseTo(START.speed * 1.12);
    expect(run.pickup).toBeCloseTo(START.pickup * 1.4);
    expect(run.cooldown("grep")).toBeCloseTo(SKILLS.grep.cooldown * 0.81);
    expect(run.damage("grep")).toBe(SKILLS.grep.damage[1]);
  });
});
