import { describe, expect, it } from "vitest";
import { ENEMIES, type EnemyKind, pickKind, spawnInterval, spawnKind, swarmSize } from "./enemies";
import { START } from "./run";

describe("enemy pacing", () => {
  it("spawns singles every 0.7 s at the start, faster with time, never under 0.15 s", () => {
    expect(spawnInterval(0)).toBe(0.7);
    expect(spawnInterval(60)).toBeLessThan(spawnInterval(30));
    expect(spawnInterval(300)).toBe(0.15);
    expect(spawnInterval(3600)).toBe(0.15);
  });

  it("starts swarms at 8, adds one every 20 s, and caps them at 40", () => {
    expect(swarmSize(0)).toBe(8);
    expect(swarmSize(19)).toBe(8);
    expect(swarmSize(20)).toBe(9);
    expect(swarmSize(10_000)).toBe(40);
  });

  it("sends only NullPointerExceptions at first, and every kind later", () => {
    const rolls = Array.from({ length: 100 }, (_, n) => n / 100);
    expect(new Set(rolls.map((roll) => spawnKind(0, roll)))).toEqual(new Set(["npe"]));
    const late = new Set<EnemyKind>(rolls.map((roll) => spawnKind(300, roll)));
    expect(late).toEqual(new Set(["npe", "runtime", "checked", "factory"]));
  });

  it("hatches mostly NPEs from a factory, now and then an IndexOutOfBounds- or ClassCastException", () => {
    const rolls = Array.from({ length: 100 }, (_, n) => n / 100);
    const kinds = rolls.map((roll) => pickKind(ENEMIES.factory.hatch!.mix, roll));
    expect(new Set(kinds)).toEqual(new Set(["npe", "ioob", "classcast"]));
    expect(kinds.filter((kind) => kind === "npe").length).toBeGreaterThanOrEqual(85);
  });

  it("makes a RuntimeException faster than Hakui, so it cannot be outrun", () => {
    expect(ENEMIES.runtime.speed).toBeGreaterThan(START.speed);
  });
});
