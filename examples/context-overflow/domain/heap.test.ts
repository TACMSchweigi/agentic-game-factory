import { describe, expect, it } from "vitest";
import { AFTERSHOCK, DUMP, Heap, LEAK } from "./heap";

describe("an OutOfMemoryError's heap", () => {
  it("eats at most one token per sip and 30 in all, so it heals 300 HP at most", () => {
    const heap = new Heap();
    const meals: number[] = [];
    for (let ms = 0; ms < 60_000; ms += 50) {
      if (heap.hungry) {
        heap.eat(2);
        meals.push(ms);
      }
      heap.tick(50);
    }
    expect(meals.length * LEAK.heal).toBe(300);
    expect(meals[1] - meals[0]).toBe(LEAK.sip);
    expect(heap.xp).toBe(60);
    expect(heap.scale).toBeCloseTo(1.3);
  });

  it("dumps every 6 s and warns for the last 1.2 s", () => {
    const heap = new Heap();
    for (let round = 0; round < 2; round++) {
      let ms = 0;
      let warned = 0;
      do {
        if (heap.warning > 0) warned += 50;
        ms += 50;
      } while (!heap.tick(50));
      expect(ms).toBe(DUMP.every);
      expect(warned).toBeGreaterThanOrEqual(DUMP.warn - 50);
      expect(warned).toBeLessThanOrEqual(DUMP.warn);
    }
  });

  it("bursts an aftershock once, after its warning, and none unless one was started", () => {
    const heap = new Heap();
    expect([heap.tickShock(50), heap.shockWarning]).toEqual([false, 0]);
    heap.shock();
    const bursts: number[] = [];
    for (let ms = 50; ms < 3000; ms += 50) {
      expect(heap.shockWarning > 0).toBe(ms <= AFTERSHOCK.warn);
      if (heap.tickShock(50)) bursts.push(ms);
    }
    expect(bursts).toEqual([AFTERSHOCK.warn]);
  });
});
