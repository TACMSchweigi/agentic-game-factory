import { describe, expect, it } from "vitest";
import { INVULNERABLE_MS, Run } from "./run";
import { type UpgradeId } from "./skills";
import { START, THINK_MS } from "./upgrades";

const offers = (run: Run) => new Set(Array.from({ length: 200 }, () => [...run.offer(Math.random)]).flat());

describe("LONG THINK", () => {
  it("builds up while Hakui stands, 20% a pick, and a step drops it", () => {
    const run = new Run();
    const base = run.damage("grep");
    run.upgrades.think = 3;
    run.stance.update(false, THINK_MS / 2);
    expect(run.damage("grep")).toBeCloseTo(base * 1.3);
    run.stance.update(false, THINK_MS * 5);
    expect(run.damage("grep")).toBeCloseTo(base * 1.6);
    run.stance.update(true, 16);
    expect(run.damage("grep")).toBe(base);
    run.stance.update(false, 0);
    expect(run.damage("grep")).toBe(base);
  });
});

describe("HOT PATH", () => {
  it("adds half the speed bonus a pick, only while Hakui moves", () => {
    const run = new Run();
    const base = run.damage("grep");
    run.upgrades.hotpath = 2;
    run.stance.update(true, 16);
    expect(run.damage("grep")).toBe(base);
    run.upgrades.inference = 1;
    expect(run.damage("grep")).toBeCloseTo(base * 1.12);
    run.stance.update(false, 16);
    expect(run.damage("grep")).toBe(base);
  });

  it("costs nothing while an artifact slows Hakui below its start speed", () => {
    const run = new Run();
    const base = run.damage("grep");
    run.upgrades.hotpath = 1;
    run.artifacts.factors.speed = 0.7;
    run.stance.update(true, 16);
    expect(run.damage("grep")).toBe(base);
  });

  it("is offered only to a Hakui faster than at the start", () => {
    const run = new Run();
    expect(offers(run)).not.toContain("hotpath");
    run.upgrades.inference = 1;
    expect(offers(run)).toContain("hotpath");
    // 110.9 px/s: the card would show +0% before and after.
    run.artifacts.factors.speed = 0.9;
    expect(run.speed).toBeGreaterThan(START.speed);
    expect(offers(run)).not.toContain("hotpath");
  });
});

describe("TRY/CATCH", () => {
  it.each([
    [1, 10_000],
    [2, 8000],
    [3, 6000],
  ])("at %i pick(s) absorbs one hit whole and returns after %i ms unhurt", (picks, back) => {
    const run = new Run();
    run.upgrades.trycatch = picks;
    expect(run.shielded).toBe(true);
    expect(run.hurt(1000)).toBe(false);
    expect([run.hp, run.shielded]).toEqual([START.hp, false]);
    // The caught hit leaves the same short invulnerability as any other.
    expect(run.hurt(5)).toBe(false);
    run.tick(INVULNERABLE_MS);
    expect(run.hurt(5)).toBe(true);
    run.tick(back - 1);
    expect(run.shielded).toBe(false);
    run.tick(1);
    expect(run.shielded).toBe(true);
  });

  it("does not catch System.exit(0)", () => {
    const run = new Run();
    run.upgrades.trycatch = 1;
    run.exit();
    expect(run.crashed).toBe(true);
  });
});

describe("the upgrade pool", () => {
  it("stops offering LONG THINK and TRY/CATCH after 3 picks", () => {
    const run = new Run();
    Object.assign(run.upgrades, { think: 2, trycatch: 2 });
    expect([...offers(run)]).toEqual(expect.arrayContaining(["think", "trycatch"]));
    Object.assign(run.upgrades, { think: 3, trycatch: 3 });
    expect(offers(run)).not.toContain("think");
    expect(offers(run)).not.toContain("trycatch");
  });

  it("POM.XML: offers only the owned kinds once a run holds 4", () => {
    const run = new Run();
    Object.assign(run.upgrades, { inference: 1, tier: 1, think: 1 });
    expect(offers(run)).toContain("uptime");
    run.upgrades.uptime = 1;
    const upgrades = [...offers(run)].filter((id): id is UpgradeId => id in run.upgrades);
    expect(upgrades.sort()).toEqual(["inference", "think", "tier", "uptime"]);
  });

  it("always leaves a chest something to grant", () => {
    const run = new Run();
    for (const id of Object.keys(run.ranks)) Object.assign(run.ranks, { [id]: 5 });
    for (const speed of [0.7, 1])
      for (const inference of [1, 4, 20]) {
        run.artifacts.factors.speed = speed;
        Object.assign(run.upgrades, { inference, think: 3, trycatch: 3, hotpath: 1 });
        expect(run.offer(Math.random, true).length, `${speed} ${inference}`).toBeGreaterThan(0);
      }
  });
});
