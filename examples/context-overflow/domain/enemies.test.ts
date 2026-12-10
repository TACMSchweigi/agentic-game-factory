import { describe, expect, it } from "vitest";
import { spawnInterval, swarmSize } from "./enemies";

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
});
