import { describe, expect, it } from "vitest";
import { ARTIFACT_IDS } from "./artifacts";
import { artifactCard } from "./cards";
import { Run } from "./run";

describe("artifacts", () => {
  it("React component: rate limit -25%, move speed -15%", () => {
    const run = new Run();
    const { speed } = run;
    const cooldown = run.cooldown("grep");
    run.artifacts.take("react");
    expect(run.cooldown("grep")).toBeCloseTo(cooldown * 0.75);
    expect(run.speed).toBeCloseTo(speed * 0.85);
  });

  it("HTML page: area +40%, damage taken +50%", () => {
    const run = new Run();
    run.artifacts.take("html");
    expect(run.area).toBeCloseTo(1.4);
    run.hurt(10);
    expect(run.hp).toBeCloseTo(run.maxHp - 15);
  });

  it("Diagram: damage +40%, XP -25%", () => {
    const run = new Run();
    const damage = run.damage("grep");
    run.artifacts.take("diagram");
    expect(run.damage("grep")).toBeCloseTo(damage * 1.4);
    run.collect(4);
    expect(run.xp).toBeCloseTo(3);
  });

  it("goes wild when it is taken again, beside an untouched second one", () => {
    const factors = { damage: 1, area: 1, rate: 1, speed: 1, taken: 1, xp: 1 };
    for (const [id, wild] of [
      ["react", { rate: 0.6, speed: 0.7 }],
      ["html", { area: 1.8, taken: 2 }],
      ["diagram", { damage: 1.8, xp: 0.5 }],
    ] as const) {
      const run = new Run();
      run.artifacts.take(id);
      expect(run.artifacts.wild).toBeUndefined();
      run.artifacts.take(id);
      expect([run.artifacts.owned, run.artifacts.wild]).toEqual([[id], id]);
      const all = Object.entries({ ...factors, ...wild });
      expect(run.artifacts.factors).toEqual(Object.fromEntries(all.map(([k, v]) => [k, expect.closeTo(v)])));
    }
    const run = new Run();
    run.artifacts.take("react");
    run.artifacts.take("html");
    expect([run.artifacts.owned, run.artifacts.wild]).toEqual([["react", "html"], undefined]);
    expect(run.artifacts.factors).toEqual({ ...factors, rate: 0.75, speed: 0.85, area: 1.4, taken: 1.5 });
  });
});

describe("an artifact's card", () => {
  it("shows exactly what taking it changes, the drawback marked as worse", () => {
    for (const [id, owned] of ARTIFACT_IDS.flatMap((each) => [
      [each, false] as const,
      [each, true] as const,
    ])) {
      const run = new Run();
      if (owned) run.artifacts.take(id);
      run.summaries.damage = run.summaries.area = 1;
      const { stats } = artifactCard(run, id);
      expect(stats.map((stat) => !!stat.worse)).toEqual([false, true]);
      run.artifacts.take(id);
      const after = artifactCard(run, id).stats.map((stat) => stat.now);
      expect(after).toEqual(stats.map((stat) => stat.next));
    }
  });
});
