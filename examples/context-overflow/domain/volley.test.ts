import { describe, expect, it } from "vitest";
import { behind, lead, LEAD_SPEED } from "./volley";

const from = { x: 0, y: 0 };
const out = { x: 0, y: 0 };

describe("a volley's second shot", () => {
  it("meets a Hakui that keeps its direction and speed", () => {
    for (const [faceX, faceY] of [
      [0, 1],
      [-1, 0],
      [-1, 1],
    ])
      for (const speed of [110, 155]) {
        const at = { x: 120, y: 0, faceX, faceY, speed };
        lead(out, from, at, 2);
        const seconds = Math.hypot(out.x, out.y) / LEAD_SPEED;
        const walked = (speed * seconds) / Math.hypot(faceX, faceY);
        expect(out.x).toBeCloseTo(120 + faceX * walked, 3);
        expect(out.y).toBeCloseTo(faceY * walked, 3);
      }
  });

  it("aims at the end of its flight when Hakui runs away too fast to meet", () => {
    lead(out, from, { x: 200, y: 0, faceX: 1, faceY: 0, speed: 155 }, 2);
    expect(out).toEqual({ x: 510, y: 0 });
  });

  it("goes to the side a standing Hakui faces", () => {
    lead(out, from, { x: 100, y: 0, faceX: 0, faceY: -1, speed: 0 }, 2);
    expect(out.x).toBe(100);
    expect(out.y).toBeLessThan(-20);
  });
});

it("sends the third shot 70 px behind Hakui, on diagonals too", () => {
  behind(out, from, { x: 100, y: 0, faceX: 1, faceY: 1, speed: 110 });
  expect(out.x).toBeLessThan(100);
  expect(out.y).toBeLessThan(0);
  expect(Math.hypot(out.x - 100, out.y)).toBeCloseTo(70);
});

it("keeps the extra shots off the straight one's path when Hakui faces along it", () => {
  for (const faceX of [1, -1]) {
    const at = { x: 150, y: 0, faceX, faceY: 0, speed: 0 };
    lead(out, from, at, 2);
    const ahead = out.y;
    behind(out, from, at);
    expect(Math.abs(ahead)).toBeCloseTo(40);
    expect(out.y).toBeCloseTo(-ahead);
  }
});
