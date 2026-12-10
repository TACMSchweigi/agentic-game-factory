import { describe, expect, it } from "vitest";
import { BURST_MS, spin, SPIN_PEAK } from "./spin";

describe("spin", () => {
  it("rests at 1 before and after a burst", () => {
    expect(spin(0)).toBe(1);
    expect(spin(BURST_MS)).toBe(1);
    expect(spin(-100)).toBe(1);
    expect(spin(BURST_MS + 100)).toBe(1);
  });

  it("holds at its peak in the middle of a burst", () => {
    expect(spin(BURST_MS / 2)).toBe(SPIN_PEAK);
  });

  it("holds at a given peak instead, and still rests at 1", () => {
    expect(spin(BURST_MS / 2, 4)).toBe(4);
    expect(spin(0, 4)).toBe(1);
    expect(spin(BURST_MS, 4)).toBe(1);
  });

  it("rises while spinning up and falls while spinning down", () => {
    expect(spin(200)).toBeLessThan(spin(400));
    expect(spin(BURST_MS - 400)).toBeGreaterThan(spin(BURST_MS - 200));
  });
});
