import { describe, expect, it } from "vitest";
import { Run } from "./run";
import { artifactChanges, changes, projectileChanges } from "./stats";

describe("artifactChanges", () => {
  it("takes a move speed drawback off the speed before the cap, as the run does", () => {
    const run = new Run();
    run.upgrades.inference = 4;
    const speed = artifactChanges(run, "react").find((stat) => stat.label === "MOVE SPEED")!;
    run.artifacts.take("react");
    expect(speed.next).toBe(`+${Math.round((run.speed / 110 - 1) * 100)}%`);
  });
});

describe("changes", () => {
  it("shows a new skill's rank 1 values with nothing before them", () => {
    expect(changes(new Run(), "edit")).toEqual([
      { label: "DAMAGE", now: "-", next: "14" },
      { label: "ARC", now: "-", next: "100DEG" },
      { label: "RATE LIMIT", now: "-", next: "1.3S" },
      { label: "CONTEXT", now: "-", next: "10K", cost: true },
    ]);
  });

  it("shows a rank up's damage and power rising and its rate limit unchanged", () => {
    expect(changes(new Run(), "grep")).toEqual([
      { label: "DAMAGE", now: "10", next: "13" },
      { label: "PIERCE", now: "1", next: "2" },
      { label: "RATE LIMIT", now: "0.9S", next: "0.9S" },
      { label: "CONTEXT", now: "8K", next: "16K", cost: true },
    ]);
  });

  it("shows Higher tier's rate limit cut and Uptime's max HP and heal", () => {
    const run = new Run();
    expect(changes(run, "tier")).toEqual([{ label: "RATE LIMIT", now: "0%", next: "-10%" }]);
    run.hp = 50;
    expect(changes(run, "uptime")).toEqual([
      { label: "MAX HP", now: "60", next: "80" },
      { label: "HP", now: "50", next: "80" },
    ]);
  });

  it("shows +1 PROJECTILE's extra shot and its damage loss, on top of the run's damage", () => {
    const run = new Run();
    run.summaries.damage = 1;
    expect(projectileChanges(run)).toEqual([
      { label: "PROJECTILES", now: "+0", next: "+1" },
      { label: "DAMAGE", now: "+8%", next: "-8%", worse: true },
    ]);
  });
});
