import { describe, expect, it } from "vitest";
import { type Block, Blocks, CELL, CODE } from "./blocks";
import { ENEMIES } from "./enemies";

const blocks = new Blocks(7);
const WIDEST = Math.max(...Object.values(ENEMIES).map((stats) => stats.radius));

/** Copies of the blocks in the cells up to `reach` from the start: at() reuses one record. */
function all(field: Blocks, reach = 12) {
  const found: Block[] = [];
  for (let row = -reach; row < reach; row++)
    for (let col = -reach; col < reach; col++) {
      const block = field.at(col * CELL.w, row * CELL.h);
      if (block) found.push({ ...block });
    }
  return found;
}

const touches = (b: Block, x: number, y: number, radius: number) =>
  x > b.x - radius && x < b.x + b.w + radius && y > b.y - radius && y < b.y + b.h + radius;

describe("the layout", () => {
  it("puts three to five blocks on an average view", () => {
    const perView = (all(blocks).length / (24 * 24)) * ((960 * 540) / (CELL.w * CELL.h));
    expect(perView).toBeGreaterThan(3);
    expect(perView).toBeLessThan(5);
  });

  it("repeats for one seed and differs for another", () => {
    expect(all(new Blocks(7))).toEqual(all(blocks));
    expect(all(new Blocks(8))).not.toEqual(all(blocks));
  });

  it("leaves the start clear for every seed", () => {
    for (let seed = 0; seed < 300; seed++)
      for (const b of all(new Blocks(seed), 2)) expect(touches(b, 0, 0, 140)).toBe(false);
  });

  it("leaves room for the widest enemy between any block and its cell's edge", () => {
    for (const b of all(blocks)) {
      const left = b.x - Math.floor(b.x / CELL.w) * CELL.w;
      const top = b.y - Math.floor(b.y / CELL.h) * CELL.h;
      expect(Math.min(left, top, CELL.w - left - b.w, CELL.h - top - b.h)).toBeGreaterThan(WIDEST);
    }
  });
});

describe("push", () => {
  const block = all(blocks)[0];
  const middle = block.y + block.h / 2;

  it("stops a body at the edge it came in by and leaves its way along the edge alone", () => {
    const body = { x: block.x - 3, y: middle };
    blocks.push(body, 7);
    expect(body).toEqual({ x: block.x - 7, y: middle });
    const above = { x: block.x + 40, y: block.y - 2 };
    blocks.push(above, 7);
    expect(above).toEqual({ x: block.x + 40, y: block.y - 7 });
  });

  it("leaves a body beside the block where it is", () => {
    const body = { x: block.x - 7, y: middle };
    blocks.push(body, 7);
    expect(body).toEqual({ x: block.x - 7, y: middle });
  });
});

describe("walk", () => {
  it("goes straight at full step where nothing is in the way", () => {
    const body = { x: 0, y: 0 };
    blocks.walk(body, 30, 40, 5, 6);
    expect(body.x).toBeCloseTo(3);
    expect(body.y).toBeCloseTo(4);
  });

  it("reaches a target from every side of a block to every side, around it, never through it", () => {
    const shapes = new Map(all(blocks).map((block) => [block.code, block]));
    expect(shapes.size).toBe(CODE.length);
    for (const block of shapes.values())
      for (const radius of [4, 6, WIDEST])
        for (let pair = 0; pair < 24 * 24; pair++) {
          const from = Math.floor(pair / 24);
          const to = pair % 24;
          expect(journey(block, from, to, radius), `from ${from} to ${to}, radius ${radius}`).toBe("arrived");
        }
  });
});

/** How a body of `radius` fares on its way from point `from` beside `block` to contact with Hakui at point `to`. */
function journey(block: Block, from: number, to: number, radius: number) {
  const body = beside(block, from, radius + 4);
  const target = beside(block, to, 7);
  const limit = 2 * (block.w + block.h) + 200;
  for (let walked = 0; walked < limit; walked += 2) {
    if (Math.hypot(target.x - body.x, target.y - body.y) <= radius + 5) return "arrived";
    blocks.walk(body, target.x, target.y, 2, radius);
    if (touches(block, body.x, body.y, radius - 0.001)) return "inside the block";
  }
  return "stuck";
}

/** Point `n` of 24 around `block`, `gap` outside its edge: six along each side. */
function beside(block: Block, n: number, gap: number) {
  const along = ((n % 6) + 0.5) / 6;
  const x = block.x + along * block.w;
  const y = block.y + along * block.h;
  const side = Math.floor(n / 6);
  if (side === 0) return { x, y: block.y - gap };
  if (side === 1) return { x, y: block.y + block.h + gap };
  return side === 2 ? { x: block.x - gap, y } : { x: block.x + block.w + gap, y };
}
