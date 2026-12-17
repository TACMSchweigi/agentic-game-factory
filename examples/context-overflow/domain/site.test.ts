import { describe, expect, it } from "vitest";
import { Blocks, CELL } from "./blocks";
import { PUZZLES, WILD_PUZZLES } from "./puzzles";
import { opened, RADIUS, ROLLS, walk } from "./site.autopilot";
import { BuildSite } from "./site";
import { MILD, PIECE_H, WILD } from "./site-layout";

const KINDS = [MILD, WILD];

describe("when and where a site opens", () => {
  it("opens once, between minutes 2 and 6", () => {
    expect([0, 0.5, 1 - 1e-9].map((roll) => new BuildSite(() => roll).openAt / 60_000)).toEqual([
      2,
      4,
      expect.closeTo(6),
    ]);
  });

  it("opens wild between minutes 10 and 16", () => {
    const at = [0, 1 - 1e-9].map((roll) => new BuildSite(() => roll, WILD).openAt / 60_000);
    expect(at).toEqual([10, expect.closeTo(16)]);
  });

  it("keeps blocks of code out of the fence, with room to walk around it", () => {
    for (let i = 0; i < 100; i++) {
      const kind = KINDS[i % 2];
      const blocks = new Blocks(i >> 1);
      const site = opened(0, kind);
      blocks.clear(site.x + kind.w / 2, site.y + kind.h / 2);
      for (let x = site.x - 40; x <= site.x + kind.w + 40; x += CELL.w / 8)
        for (let y = site.y - 40; y <= site.y + kind.h + 40; y += CELL.h / 8)
          expect(blocks.covers(x, y)).toBe(false);
    }
  });

  it("leaves Hakui room around every loose line", () => {
    for (const [kind, roll] of KINDS.flatMap((each) => ROLLS.map((at) => [each, at] as const))) {
      const site = opened(roll, kind);
      const { pieces } = site;
      for (const a of pieces) {
        expect(a.x - site.x).toBeGreaterThan(2 * RADIUS);
        expect(site.x + kind.w - a.x - a.w).toBeGreaterThan(2 * RADIUS);
        expect(a.y - site.y).toBeGreaterThan(2 * RADIUS);
        expect(site.y + kind.h - a.y - a.h).toBeGreaterThan(2 * RADIUS);
        const apart = pieces
          .filter((b) => b !== a)
          .map((b) => Math.max(b.x - a.x - a.w, a.x - b.x - b.w, b.y - a.y - a.h, a.y - b.y - b.h));
        expect(Math.min(...apart)).toBeGreaterThan(2 * RADIUS);
      }
    }
  });
});

describe("shoving", () => {
  it("moves a line at the shove's pace and holds the body behind it", () => {
    const site = opened();
    const [piece] = site.pieces;
    const from = piece.x;
    const body = { x: piece.x - RADIUS, y: piece.y + PIECE_H / 2 };
    body.x += 2;
    site.shove(body, RADIUS, 2, 0);
    expect(piece.x - from).toBeCloseTo(0.8);
    expect(body.x).toBeCloseTo(piece.x - RADIUS);
  });

  it("goes faster on a wild site, which has more lines", () => {
    const site = opened(0, WILD);
    const [piece] = site.pieces;
    const from = piece.x;
    site.shove({ x: from - RADIUS + 2, y: piece.y + PIECE_H / 2 }, RADIUS, 2, 0);
    expect(piece.x - from).toBeCloseTo(1.2);
  });

  it("never moves a line for a body that does not walk", () => {
    const site = opened();
    const [piece] = site.pieces;
    const from = piece.x;
    const body = { x: piece.x - RADIUS + 3, y: piece.y + PIECE_H / 2 };
    site.shove(body, RADIUS, 0, 0);
    expect(piece.x).toBe(from);
    expect(body.x).toBe(piece.x - RADIUS);
  });

  it("moves a line diagonally with a body that walks diagonally, which keeps its place on it", () => {
    const site = opened();
    const [piece] = site.pieces;
    const { x, y } = piece;
    const body = { x: x - RADIUS, y: y + PIECE_H / 2 };
    for (let frame = 0; frame < 50; frame++) {
      body.x += 1;
      body.y += 1;
      site.shove(body, RADIUS, 1, 1);
    }
    expect(piece.x - x).toBeCloseTo(20);
    expect(piece.y - y).toBeCloseTo(20);
    expect(body.y - piece.y).toBeCloseTo(PIECE_H / 2);
  });

  it("lets a diagonal body slip along a line that the fence holds", () => {
    const site = opened();
    const [piece] = site.pieces;
    piece.y = site.y + 20;
    const body = { x: piece.x - RADIUS, y: piece.y + PIECE_H / 2 };
    body.x += 1;
    body.y -= 1;
    site.shove(body, RADIUS, 1, -1);
    expect(piece.y).toBe(site.y + 20);
    expect(body.y).toBe(piece.y + PIECE_H / 2 - 1);
  });
});

describe("the space around a shoved line", () => {
  it("stops a line short of the fence, so Hakui still fits behind it", () => {
    for (const [dx, dy] of [
      [-1, 0],
      [1, 0],
      [0, -1],
      [0, 1],
    ]) {
      const site = opened();
      for (const piece of site.pieces) {
        const body = {
          x: piece.x + site.pieceW / 2 - dx * (site.pieceW / 2 + RADIUS),
          y: piece.y + PIECE_H / 2 - dy * (PIECE_H / 2 + RADIUS),
        };
        walk(site, body, [dx, dy], () => false);
        expect(piece.x - site.x).toBeGreaterThanOrEqual(2 * RADIUS);
        expect(site.x + MILD.w - piece.x - piece.w).toBeGreaterThanOrEqual(2 * RADIUS);
        expect(piece.y - site.y).toBeGreaterThanOrEqual(2 * RADIUS);
        expect(site.y + MILD.h - piece.y - PIECE_H).toBeGreaterThanOrEqual(2 * RADIUS);
      }
    }
  });

  it("never shoves one line into another", () => {
    const site = opened();
    const [top, bottom] = site.pieces;
    expect(top.x).toBe(bottom.x);
    walk(site, { x: top.x + 20, y: top.y - RADIUS }, [0, 1], () => false);
    expect(top.y + PIECE_H).toBeLessThanOrEqual(bottom.y);
    expect(bottom.y - top.y - PIECE_H).toBeLessThan(2);
  });
});

describe("the puzzles", () => {
  it("keep every line short enough for the site, and no decoy stands out by its length", () => {
    for (const [puzzles, most] of [
      [PUZZLES, 32],
      [WILD_PUZZLES, 36],
    ] as const)
      for (const { lines, decoys } of puzzles) {
        const longest = Math.max(...lines.map((line) => line.length));
        expect(longest).toBeLessThanOrEqual(most);
        for (const decoy of decoys) expect(decoy.length).toBeLessThanOrEqual(longest);
      }
  });

  it("have a slot per line: 3 and two decoys, wild 4 to 7 and one decoy", () => {
    const sizes = (puzzles: typeof PUZZLES) =>
      puzzles.map(({ code, lines, decoys }) => {
        expect(code.filter((row) => row === null)).toHaveLength(lines.length);
        return [lines.length, decoys.length];
      });
    expect(sizes(PUZZLES)).toEqual(PUZZLES.map(() => [3, 2]));
    expect(sizes(WILD_PUZZLES)).toEqual([
      [4, 1],
      [5, 1],
      [6, 1],
      [7, 1],
    ]);
  });

  it("leave room for a wild build's two lines of words above and below the method", () => {
    for (const roll of ROLLS) {
      const { slab } = opened(roll, WILD);
      expect(slab.y).toBeGreaterThanOrEqual(34);
      expect(WILD.h - slab.y - slab.h).toBeGreaterThanOrEqual(34);
    }
  });
});
