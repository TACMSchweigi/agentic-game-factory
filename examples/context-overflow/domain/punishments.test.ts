import { describe, expect, it } from "vitest";
import { logStep, rollPunishment } from "./punishments";
import { Run } from "./run";

const rolled = (run: Run) =>
  new Set(Array.from({ length: 30 }, (_, i) => rollPunishment(run, () => (i + 0.5) / 30)));

describe("a failed wild build", () => {
  it("rolls one of three punishments", () => {
    expect(rolled(new Run())).toEqual(new Set(["log", "burst", "block"]));
  });

  it("logs 15k of context, 30k at most, then punishes another way", () => {
    const run = new Run();
    const before = run.context;
    run.log += logStep(run);
    expect(run.context - before).toBe(15);
    run.log += logStep(run);
    expect(run.context - before).toBe(30);
    expect(logStep(run)).toBe(0);
    expect(rolled(run)).toEqual(new Set(["burst", "block"]));
  });

  it("never logs past a full window", () => {
    const run = new Run();
    run.ranks.grep = 5;
    run.ranks.edit = 5;
    run.log += logStep(run);
    expect([run.log, run.context]).toEqual([10, 100]);
    expect(rolled(run)).toEqual(new Set(["burst", "block"]));
  });

  it("makes a skill pick overflow while the log stands", () => {
    const run = new Run();
    Object.assign(run.ranks, { grep: 5, edit: 4 });
    expect(run.overflows("bash")).toBe(false);
    run.log += logStep(run);
    expect(run.overflows("bash")).toBe(true);
    run.log = 0;
    expect(run.overflows("bash")).toBe(false);
  });
});
