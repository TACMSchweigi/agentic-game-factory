import { describe, expect, it } from "vitest";
import { ARTIFACT_IDS } from "./artifacts";
import { artifactCard } from "./cards";
import { Run } from "./run";

describe("artifacts", () => {
  it("React component: rate limit -25%, move speed -15%", () => {
    const run = new Run();
    const { speed } = run;
    const cooldown = run.cooldown("grep");
    run.take("react");
    expect(run.cooldown("grep")).toBeCloseTo(cooldown * 0.75);
    expect(run.speed).toBeCloseTo(speed * 0.85);
  });

  it("HTML page: area +40%, damage taken +50%", () => {
    const run = new Run();
    run.take("html");
    expect(run.area).toBeCloseTo(1.4);
    run.hurt(10);
    expect(run.hp).toBeCloseTo(run.maxHp - 15);
  });

  it("Diagram: damage +40%, XP -25%", () => {
    const run = new Run();
    const damage = run.damage("grep");
    run.take("diagram");
    expect(run.damage("grep")).toBeCloseTo(damage * 1.4);
    run.collect(4);
    expect(run.xp).toBeCloseTo(3);
  });

  it("shows on the card exactly what taking it changes, the drawback marked as worse", () => {
    for (const id of ARTIFACT_IDS) {
      const run = new Run();
      run.summaries.damage = run.summaries.area = 1;
      const { stats } = artifactCard(run, id);
      expect(stats.map((stat) => !!stat.worse)).toEqual([false, true]);
      run.take(id);
      expect(artifactCard(run, id).stats.map((stat) => stat.now)).toEqual(stats.map((stat) => stat.next));
    }
  });
});
