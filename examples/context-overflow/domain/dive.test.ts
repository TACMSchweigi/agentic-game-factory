import { describe, expect, it } from "vitest";
import { Dive, DIVE } from "./dive";

const FRAME = 10;

/** Ticks until `phase` begins, with Hakui toX, toY away; the px it dived until then. */
function until(dive: Dive, phase: Dive["phase"], toX: number, toY: number) {
  let px = 0;
  for (let ms = 0; dive.phase !== phase; ms += FRAME) {
    if (ms > 10_000) throw new Error(`no ${phase}`);
    px += dive.tick(FRAME, toX, toY);
  }
  return px;
}

describe("a RuntimeException's dive", () => {
  it("starts only within range", () => {
    const dive = new Dive();
    for (let n = 0; n < 500; n++) dive.tick(FRAME, DIVE.range + 1, 0);
    expect(dive.phase).toBe("fly");
    dive.tick(FRAME, DIVE.range - 1, 0);
    expect(dive.phase).toBe("fold");
  });

  it("keeps the direction it folded its wings in, so a step aside dodges it", () => {
    const dive = new Dive();
    until(dive, "fold", 50, 0);
    expect(until(dive, "dive", 0, 50)).toBe(0);
    expect(until(dive, "fly", 0, 50)).toBeCloseTo(DIVE.px);
    expect(dive.angle).toBe(0);
  });

  it("flies on for a while before it dives again", () => {
    const dive = new Dive();
    until(dive, "dive", 50, 0);
    until(dive, "fly", 50, 0);
    for (let ms = FRAME; ms < DIVE.rest; ms += FRAME) dive.tick(FRAME, 50, 0);
    expect(dive.phase).toBe("fly");
    dive.tick(FRAME, 50, 0);
    expect(dive.phase).toBe("fold");
  });

  it("stands still in a GC pause", () => {
    const dive = new Dive();
    until(dive, "dive", 50, 0);
    const { left } = dive;
    expect(dive.tick(0, 50, 0)).toBe(0);
    expect(dive.left).toBe(left);
  });
});
