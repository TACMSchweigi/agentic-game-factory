import { describe, expect, it } from "vitest";
import { densest, distance2 } from "./cluster";

const at = (x: number, y: number) => ({ x, y });

describe("densest", () => {
  it("picks a point of the biggest cluster within range", () => {
    const points = [at(100, 0), at(0, 50), at(4, 50), at(0, 54), at(-80, 0), at(-84, 0)];
    expect([1, 2, 3]).toContain(densest(points, points.length, at(0, 0), 200, 10));
  });

  it("ignores points out of range and past count", () => {
    const points = [at(10, 0), at(500, 0), at(502, 0), at(504, 0), at(12, 0), at(14, 0)];
    expect(densest(points, 1, at(0, 0), 100, 10)).toBe(0);
    expect([0, 4, 5]).toContain(densest(points, points.length, at(0, 0), 100, 10));
  });

  it("is -1 when no point lies in range", () => {
    expect(densest([at(500, 0)], 1, at(0, 0), 100, 10)).toBe(-1);
    expect(densest([], 0, at(0, 0), 100, 10)).toBe(-1);
  });

  it("measures squared distance", () => {
    expect(distance2(at(1, 2), at(4, 6))).toBe(25);
  });
});
