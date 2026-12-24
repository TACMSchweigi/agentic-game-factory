import { describe, expect, it } from "vitest";
import { seeded } from "./random";
import { ENEMIES, HYPER, speedScale } from "./enemies";
import { MAX_CONTEXT } from "./rot";
import { INVULNERABLE_MS, Run, STUN, xpToNext } from "./run";
import { SPEED_CAP, START } from "./upgrades";
import { SKILLS } from "./skills";
import { REPEAT, summaryBonus } from "./summaries";

describe("move speed", () => {
  it("stops at SPEED_CAP, below the fastest enemy from HYPER on, and then offers no Faster inference", () => {
    const run = new Run();
    const offers = () => Array.from({ length: 50 }, () => [...run.offer(Math.random)]).flat();
    const fastest = Math.max(...Object.values(ENEMIES).map((enemy) => enemy.speed));
    expect(SPEED_CAP).toBeLessThan(fastest * speedScale(HYPER));
    expect(offers()).toContain("inference");
    // 154.54 px/s: a fourth pick would show 155 before and after.
    run.upgrades.inference = 3;
    expect(offers()).not.toContain("inference");
    run.upgrades.inference = 20;
    expect(run.speed).toBe(SPEED_CAP);
    expect(offers()).not.toContain("inference");
  });
});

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

  it("stuns longer than a hit's invulnerability, then not again for STUN.immune ms", () => {
    const run = new Run();
    expect(STUN.ms).toBeGreaterThan(INVULNERABLE_MS);
    expect(run.stun()).toBe(true);
    run.tick(STUN.ms - 1);
    expect(run.stunned).toBe(true);
    run.tick(1);
    expect(run.stunned).toBe(false);
    run.tick(STUN.immune - 1);
    expect(run.stun()).toBe(false);
    run.tick(1);
    expect(run.stun()).toBe(true);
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

describe("context", () => {
  it("adds up each skill rank's context: Grep 8k, Edit 10k, Bash 15k, Subagent 12k", () => {
    const run = new Run();
    expect(run.context).toBe(8);
    Object.assign(run.ranks, { grep: 2, edit: 1, bash: 3, subagent: 2 });
    expect(run.context).toBe(16 + 10 + 45 + 24);
  });

  it("sends no shot astray at 80k, about 25% at 88k and about 40% at 100k", () => {
    const run = new Run();
    run.seed(1);
    Object.assign(run.ranks, { grep: 0, bash: 4, edit: 2 });
    expect(run.context).toBe(MAX_CONTEXT * 0.8);
    expect(Array.from({ length: 1000 }, () => run.astray()).filter(Boolean)).toHaveLength(0);
    run.ranks.grep = 1;
    const astray = Array.from({ length: 1000 }, () => run.astray()).filter(Boolean).length;
    expect(run.rotChance).toBeCloseTo(0.25);
    expect(astray).toBeGreaterThan(210);
    expect(astray).toBeLessThan(290);
    Object.assign(run.ranks, { grep: 0, bash: 4, edit: 4 });
    expect(run.context).toBe(MAX_CONTEXT);
    expect(run.rotChance).toBeCloseTo(0.4);
  });

  it("sends a stray shot a unit length in a direction that changes from roll to roll", () => {
    const run = new Run();
    run.seed(3);
    const out = { x: 0, y: 0 };
    const angles = new Set<number>();
    for (let k = 0; k < 20; k++) {
      run.stray(out);
      expect(Math.hypot(out.x, out.y)).toBeCloseTo(1);
      angles.add(Math.round(Math.atan2(out.y, out.x) * 100));
    }
    expect(angles.size).toBe(20);
  });
});

describe("compact", () => {
  it("marks a skill pick that would push context past 100k, never an upgrade", () => {
    const run = new Run();
    Object.assign(run.ranks, { grep: 5, edit: 5 });
    expect(run.context).toBe(90);
    expect([run.overflows("edit"), run.overflows("bash"), run.overflows("grep")]).toEqual([
      false,
      true,
      false,
    ]);
    expect(run.overflows("uptime")).toBe(false);
  });

  it("offers the three owned skills taking the most context, most first", () => {
    const run = new Run();
    Object.assign(run.ranks, { grep: 1, edit: 2, bash: 3, subagent: 1 });
    expect(run.offerCompaction()).toEqual(["bash", "edit", "subagent"]);
  });

  it("halves a skill rounded down and takes the summary", () => {
    const run = new Run();
    Object.assign(run.ranks, { grep: 5, edit: 1 });
    run.compact("grep", "damage");
    run.compact("edit", "damage");
    expect([run.ranks.grep, run.ranks.edit]).toEqual([2, 0]);
    expect(run.damageMultiplier).toBeCloseTo(1 + 0.08 + 0.08 * REPEAT);
  });

  it("applies each summary: damage, rate limit, area and tokens", () => {
    const run = new Run();
    Object.assign(run.summaries, { damage: 1, rate: 1, area: 1, tokens: 1 });
    expect(run.damage("grep")).toBeCloseTo(SKILLS.grep.damage[0] * 1.08);
    expect(run.cooldown("grep")).toBeCloseTo(SKILLS.grep.cooldown * 0.94);
    expect(run.area).toBeCloseTo(1.1);
    run.collect(1);
    expect(run.xp).toBeCloseTo(1.1);
  });

  it("gives each repeat of a summary 90% of its last step", () => {
    expect(summaryBonus("area", 0)).toBe(0);
    expect(summaryBonus("area", 3)).toBeCloseTo(0.1 + 0.09 + 0.081);
  });

  it("offers three distinct summaries", () => {
    const run = new Run();
    run.seed(5);
    for (let k = 0; k < 20; k++) {
      const offer = [...run.offerSummaries()];
      expect(new Set(offer).size).toBe(3);
      expect(run.offerSummaries(), "an offer stands until taken").toEqual(offer);
      run.compact("grep", offer[0]);
    }
  });

  it("rolls only picks that fit for a RELEASE chest", () => {
    const run = new Run();
    Object.assign(run.ranks, { grep: 5, edit: 5 });
    for (let seed = 0; seed < 50; seed++) {
      const choices = run.offer(() => (seed * 0.137) % 1, true);
      expect(choices.filter((id) => run.overflows(id))).toEqual([]);
    }
  });
});

describe("+1 PROJECTILE", () => {
  it("is offered rarely, and never once taken", () => {
    const run = new Run();
    run.seed(7);
    const offers = () => {
      let offered = 0;
      for (let k = 0; k < 1000; k++) {
        const offer = [...run.offerSummaries()];
        expect(new Set(offer).size).toBe(3);
        if (offer.includes("projectile")) offered++;
        run.summaryChoices.length = 0;
      }
      return offered;
    };
    const rare = offers();
    expect(rare).toBeGreaterThan(25);
    expect(rare).toBeLessThan(80);
    run.compact("grep", "projectile");
    expect(offers()).toBe(0);
  });

  it("costs 15% damage and gives Subagent a drone", () => {
    const run = new Run();
    run.summaries.projectile = 1;
    expect(run.damage("grep")).toBeCloseTo(SKILLS.grep.damage[0] * 0.85);
    expect(run.powerAt("subagent", 5)).toBe(6);
    expect(run.power("grep")).toBe(SKILLS.grep.power[0]);
  });
});

describe("held pick", () => {
  it("counts a held pick on /compact: Grep 4 picked to 5 and halved ends at 2, the pick used up", () => {
    const run = new Run();
    Object.assign(run.ranks, { grep: 4, edit: 5, subagent: 1 });
    run.pending = 1;
    run.choices.push("grep");
    expect(run.overflows("grep")).toBe(true);
    run.held = "grep";
    expect(run.rankOf("grep")).toBe(5);
    expect(run.offerCompaction()).toEqual(["sed", "edit", "grep"]);
    run.compact("grep", "damage");
    expect([run.ranks.grep, run.held, run.pending, run.choices.length]).toEqual([2, undefined, 0, 0]);
  });

  it("never offers a held NEW skill for halving: it is not owned yet", () => {
    const run = new Run();
    Object.assign(run.ranks, { grep: 5, edit: 5 });
    run.held = "bash";
    expect(run.offerCompaction()).toEqual(["sed", "edit", "grep"]);
  });
});

describe("seeded", () => {
  it("repeats its rolls for the same seed and stays in [0, 1)", () => {
    const a = seeded(42);
    const b = seeded(42);
    const rolls = Array.from({ length: 1000 }, () => a());
    expect(rolls).toEqual(Array.from({ length: 1000 }, () => b()));
    expect(Math.min(...rolls)).toBeGreaterThanOrEqual(0);
    expect(Math.max(...rolls)).toBeLessThan(1);
  });
});
