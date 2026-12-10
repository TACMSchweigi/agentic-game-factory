import { describe, expect, it } from "vitest";
import { alongBeam, inSector } from "./geometry";

const origin = { x: 0, y: 0 };
const right = { x: 1, y: 0 };

describe("alongBeam", () => {
  it("gives the distance along the beam of a point within reach", () => {
    expect(alongBeam({ x: 100, y: 6 }, origin, right, 300, 7)).toBe(100);
    expect(alongBeam({ x: 50, y: -7 }, origin, right, 300, 7)).toBe(50);
  });

  it("misses a point beside, beyond or behind the beam", () => {
    expect(alongBeam({ x: 100, y: 8 }, origin, right, 300, 7)).toBe(-1);
    expect(alongBeam({ x: 308, y: 0 }, origin, right, 300, 7)).toBe(-1);
    expect(alongBeam({ x: -8, y: 0 }, origin, right, 300, 7)).toBe(-1);
  });

  it("follows a diagonal beam from any start", () => {
    const dir = { x: Math.SQRT1_2, y: Math.SQRT1_2 };
    expect(alongBeam({ x: 110, y: 110 }, { x: 10, y: 10 }, dir, 300, 7)).toBeCloseTo(100 * Math.SQRT2);
    expect(alongBeam({ x: 110, y: 10 }, { x: 10, y: 10 }, dir, 300, 7)).toBe(-1);
  });
});

describe("inSector", () => {
  it("hits in front within the radius and misses past it", () => {
    expect(inSector({ x: 30, y: 0 }, origin, right, 34, 100)).toBe(true);
    expect(inSector({ x: 35, y: 0 }, origin, right, 34, 100)).toBe(false);
    expect(inSector(origin, origin, right, 34, 100)).toBe(true);
  });

  it("hits within half the arc of the facing and misses outside it", () => {
    const at = (degrees: number) => ({
      x: 20 * Math.cos((degrees * Math.PI) / 180),
      y: 20 * Math.sin((degrees * Math.PI) / 180),
    });
    expect(inSector(at(49), origin, right, 34, 100)).toBe(true);
    expect(inSector(at(-49), origin, right, 34, 100)).toBe(true);
    expect(inSector(at(51), origin, right, 34, 100)).toBe(false);
    expect(inSector(at(180), origin, right, 34, 250)).toBe(false);
    expect(inSector(at(120), origin, right, 34, 250)).toBe(true);
  });
});
