import { describe, expect, it } from "vitest";
import { Charge, CHARGE } from "./charge";

const FRAME = 10;

/** Plays one whole cycle with Hakui straight to the right: the px of each dash, by round. */
function cycle(charge: Charge) {
  const rounds: number[][] = [];
  while (charge.phase !== "dazed") {
    const { phase, round } = charge;
    const px = charge.tick(FRAME, 100, 0);
    rounds[round - 1] ??= [];
    if (phase === "aim" && charge.phase === "dash") rounds[round - 1].push(0);
    if (px) rounds[round - 1][rounds[round - 1].length - 1] += px;
  }
  return rounds.map((dashes) => dashes.map(Math.round));
}

describe("the recursive charge", () => {
  it("dashes once, then twice, three and four times, and is dazed", () => {
    const { px } = CHARGE;
    expect(cycle(new Charge())).toEqual([[px], [px, px], [px, px, px], [px, px, px, px]]);
  });

  it("starts again at one dash once the daze is over", () => {
    const charge = new Charge();
    cycle(charge);
    for (let ms = 0; ms < CHARGE.dazed; ms += FRAME) charge.tick(FRAME, 100, 0);
    expect([charge.phase, charge.round]).toEqual(["walk", 1]);
  });

  it("keeps the direction it aimed in, so a step aside dodges the dash", () => {
    const charge = new Charge();
    while (charge.phase !== "aim") charge.tick(FRAME, 100, 0);
    while ((charge.phase as string) !== "walk") {
      charge.tick(FRAME, 0, 100);
      expect([charge.dx, charge.dy]).toEqual([1, 0]);
    }
  });

  it("stands still in a GC pause", () => {
    const charge = new Charge();
    while (charge.phase !== "dash") charge.tick(FRAME, 100, 0);
    const { left } = charge;
    expect(charge.tick(0, 100, 0)).toBe(0);
    expect(charge.left).toBe(left);
  });
});
