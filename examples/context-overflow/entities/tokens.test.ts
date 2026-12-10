import type Phaser from "phaser";
import { describe, expect, it } from "vitest";
import { TOKEN_CAPACITY, Tokens } from "./tokens";

// A stand-in for the few sprite calls the pool makes, so the pool runs without a renderer.
function sprite() {
  const s = {
    x: 0,
    y: 0,
    setPosition: (x: number, y: number) => Object.assign(s, { x, y }),
    setDepth: () => s,
    setActive: () => s,
    setVisible: () => s,
  };
  return s;
}
const scene = { add: { sprite } } as unknown as Phaser.Scene;
const FRAME = 1000 / 60;

describe("Tokens", () => {
  it("keeps every token's XP when the pool is full, moving the oldest one's value into the new drop", () => {
    const tokens = new Tokens(scene);
    for (let i = 0; i < TOKEN_CAPACITY + 5; i++) tokens.drop(1000, 1000, 1);
    expect(tokens.value.reduce((sum, v) => sum + v, 0)).toBe(TOKEN_CAPACITY + 5);
    let collected = 0;
    for (let f = 0; f < 600; f++) collected += tokens.update(FRAME, 1000, 1000, 40);
    expect(collected).toBe(TOKEN_CAPACITY + 5);
  });

  it("leaves a token outside the pickup radius and pulls one inside it in, even after Hakui walks off", () => {
    const tokens = new Tokens(scene);
    tokens.drop(100, 0, 3);
    expect(tokens.update(FRAME, 0, 0, 40)).toBe(0);
    expect(tokens.pulled[0]).toBe(0);
    let collected = tokens.update(FRAME, 70, 0, 40);
    expect(tokens.pulled[0]).toBe(1);
    for (let f = 0; f < 120 && !collected; f++) collected = tokens.update(FRAME, 0, 0, 40);
    expect(collected).toBe(3);
    expect(tokens.alive[0]).toBe(0);
  });
});
