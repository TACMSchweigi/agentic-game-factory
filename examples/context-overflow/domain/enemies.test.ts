import { describe, expect, it } from "vitest";
import {
  ENEMIES,
  type EnemyKind,
  HYPER,
  hpScale,
  LATE,
  pickKind,
  spawnInterval,
  spawnKind,
  speedScale,
  swarmSize,
} from "./enemies";
import { START } from "./upgrades";

describe("enemy pacing", () => {
  it("spawns singles every 0.7 s at the start, 0.15 s at five minutes, and faster still after", () => {
    expect(spawnInterval(0)).toBe(0.7);
    expect(spawnInterval(60)).toBeLessThan(spawnInterval(30));
    expect(spawnInterval(LATE)).toBe(0.15);
    expect(spawnInterval(HYPER - 1)).toBeLessThan(0.15);
    expect(spawnInterval(HYPER)).toBeLessThan(spawnInterval(HYPER - 1) / 1.1);
  });

  it("starts swarms at 8, adds one every 20 s up to 40, and past five minutes lets them grow on", () => {
    expect(swarmSize(0)).toBe(8);
    expect(swarmSize(19)).toBe(8);
    expect(swarmSize(20)).toBe(9);
    expect(swarmSize(LATE)).toBe(23);
    expect(swarmSize(900)).toBeGreaterThan(40);
  });

  it("makes enemies tougher and faster past five minutes, and faster again from HYPER on", () => {
    expect([hpScale(0), hpScale(LATE), speedScale(0), speedScale(LATE)]).toEqual([1, 1, 1, 1]);
    expect(hpScale(900)).toBeGreaterThan(hpScale(LATE));
    expect(speedScale(HYPER - 1)).toBeGreaterThan(speedScale(LATE));
    expect(speedScale(HYPER)).toBeGreaterThan(speedScale(HYPER - 1) * 1.1);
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
