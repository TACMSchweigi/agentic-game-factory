import { describe, expect, it } from "vitest";
import { ELITE_GAP, eliteKind, EliteTimer, OOM_FROM } from "./elites";
import { ENEMIES } from "./enemies";

/** Ms until `timer` is due, in steps of 50 ms. */
function wait(timer: EliteTimer) {
  let ms = 0;
  do ms += 50;
  while (!timer.tick(50));
  return ms;
}

describe("elites", () => {
  it("come 2 to 3 minutes after the start and after the last one's end", () => {
    for (const roll of [0, 0.5, 0.999]) {
      const timer = new EliteTimer(() => roll);
      for (let round = 0; round < 2; round++) {
        const ms = wait(timer);
        expect(ms).toBeGreaterThanOrEqual(ELITE_GAP.min);
        expect(ms).toBeLessThanOrEqual(ELITE_GAP.max + 50);
        timer.restart(() => roll);
      }
    }
  });

  it("stay due until one has found a free pool slot", () => {
    const timer = new EliteTimer(() => 0);
    wait(timer);
    expect(timer.tick(50)).toBe(true);
  });

  it("are StackOverflowErrors at first and either kind later", () => {
    expect([0, 0.49, 0.5, 0.99].map((roll) => eliteKind(OOM_FROM - 1, roll))).not.toContain("oom");
    expect([0, 0.99].map((roll) => eliteKind(OOM_FROM, roll))).toEqual(["oom", "soe"]);
  });

  it("are far tougher than any exception", () => {
    const normal = Object.values(ENEMIES).filter((stats) => !stats.elite);
    for (const kind of ["soe", "oom"] as const)
      expect(ENEMIES[kind].hp).toBeGreaterThan(Math.max(...normal.map((stats) => stats.hp)));
  });
});
