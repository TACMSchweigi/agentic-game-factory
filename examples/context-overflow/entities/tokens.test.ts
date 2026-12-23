import type Phaser from "phaser";
import { describe, expect, it } from "vitest";
import { BIG, TOKEN_CAPACITY, Tokens } from "./tokens";

// A stand-in for the few sprite calls the pool makes, so the pool runs without a renderer.
function sprite() {
  const s = {
    x: 0,
    y: 0,
    setPosition: (x: number, y: number) => Object.assign(s, { x, y }),
    setDepth: () => s,
    setActive: () => s,
    scale: 1,
    setVisible: () => s,
    setScale: (scale: number) => Object.assign(s, { scale }),
  };
  return s;
}
const scene = { add: { sprite } } as unknown as Phaser.Scene;
const FRAME = 1000 / 60;

describe("Tokens", () => {
  it("adds a drop on a full pool to the nearest token, which grows once it holds BIG tokens' worth", () => {
    const tokens = new Tokens(scene);
    for (let i = 0; i < TOKEN_CAPACITY; i++) tokens.drop(i * 100, 0, 1);
    const { x, y } = tokens.sprites[42];
    for (let n = 0; n < BIG - 1; n++) tokens.drop(42 * 100 + 3, 0, 1);
    expect(tokens.alive.reduce((sum, a) => sum + a, 0)).toBe(TOKEN_CAPACITY);
    expect(tokens.value[42]).toBe(BIG);
    expect([tokens.sprites[42].x, tokens.sprites[42].y]).toEqual([x, y]);
    expect(tokens.sprites[42].scale).toBe(2);
    expect(tokens.sprites[41].scale).toBe(1);
  });

  it("keeps every token's XP when the pool is full", () => {
    const tokens = new Tokens(scene);
    for (let i = 0; i < TOKEN_CAPACITY + 5; i++) tokens.drop(1000, 1000, 1);
    expect(tokens.value.reduce((sum, v) => sum + v, 0)).toBe(TOKEN_CAPACITY + 5);
    let collected = 0;
    for (let f = 0; f < 600; f++) collected += tokens.update(FRAME, 1000, 1000, 40);
    expect(collected).toBe(TOKEN_CAPACITY + 5);
  });

  it("merges idle tokens close together into one worth their XP, leaving far and pulled ones alone", () => {
    const tokens = new Tokens(scene);
    for (let n = 0; n < 12; n++) tokens.drop(500, 500, 1);
    tokens.drop(900, 500, 2);
    tokens.drop(0, 0, 3);
    tokens.update(FRAME, 30, 0, 40);
    tokens.collectGarbage();
    const live = [...tokens.alive.keys()].filter((i) => tokens.alive[i]);
    expect(live.map((i) => tokens.value[i]).sort((a, b) => a - b)).toEqual([2, 3, 12]);
    const big = live.find((i) => tokens.value[i] === 12)!;
    expect(tokens.sprites[big].scale).toBe(2);
    expect(tokens.pulled[live.find((i) => tokens.value[i] === 3)!]).toBe(1);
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
