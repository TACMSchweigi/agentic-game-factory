import { describe, expect, it } from "vitest";
import { Director } from "./director";
import { spawnInterval, SWARM_EVERY, swarmSize } from "./enemies";

describe("Director", () => {
  it("spawns one enemy at once, then one per spawn interval", () => {
    const director = new Director();
    const due = { singles: 0, swarm: 0 };
    expect(director.tick(0, 0, due)).toBe(due);
    expect(due.singles).toBe(1);
    const interval = spawnInterval(0) * 1000;
    director.tick(interval - 1, 0, due);
    expect(due.singles).toBe(0);
    director.tick(1, 0, due);
    expect(due.singles).toBe(1);
  });

  it("catches up on every single spawn a long frame skipped", () => {
    const director = new Director();
    const due = { singles: 0, swarm: 0 };
    director.tick(0, 0, due);
    director.tick(spawnInterval(0) * 1000 * 3, 0, due);
    expect(due.singles).toBe(3);
  });

  it("sends a swarm every SWARM_EVERY seconds, sized for the run time", () => {
    const director = new Director();
    const due = { singles: 0, swarm: 0 };
    director.tick(SWARM_EVERY * 1000 - 1, 0, due);
    expect(due.swarm).toBe(0);
    director.tick(1, 100, due);
    expect(due.swarm).toBe(swarmSize(100));
    director.tick(1, 100, due);
    expect(due.swarm).toBe(0);
  });
});
