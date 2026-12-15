import { describe, expect, it } from "vitest";
import { Blocks, CELL } from "./blocks";
import { PUZZLES } from "./puzzles";
import { opened, RADIUS, ROLLS, walk } from "./site.autopilot";
import { BuildSite, OPENS, PIECE_H, SITE } from "./site";

describe("when and where a site opens", () => {
  it("opens once, between minutes 2 and 6", () => {
    expect(new BuildSite(() => 0).openAt).toBe(OPENS.from);
    expect(new BuildSite(() => 0.5).openAt).toBe(4 * 60_000);
    expect([OPENS.from, OPENS.to]).toEqual([2 * 60_000, 6 * 60_000]);
  });

  it("keeps blocks of code out of the fence, with room to walk around it", () => {
    for (let seed = 0; seed < 50; seed++) {
      const blocks = new Blocks(seed);
      const site = opened();
      blocks.clear(site.x + SITE.w / 2, site.y + SITE.h / 2);
      for (let x = site.x - 40; x <= site.x + SITE.w + 40; x += CELL.w / 8)
        for (let y = site.y - 40; y <= site.y + SITE.h + 40; y += CELL.h / 8)
          expect(blocks.covers(x, y)).toBe(false);
    }
  });

  it("leaves Hakui room around every loose line", () => {
    for (const roll of ROLLS) {
      const site = opened(roll);
      const { pieces } = site;
      for (const a of pieces) {
        expect(a.x - site.x).toBeGreaterThan(2 * RADIUS);
        expect(site.x + SITE.w - a.x - a.w).toBeGreaterThan(2 * RADIUS);
        expect(a.y - site.y).toBeGreaterThan(2 * RADIUS);
        expect(site.y + SITE.h - a.y - a.h).toBeGreaterThan(2 * RADIUS);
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
        expect(site.x + SITE.w - piece.x - piece.w).toBeGreaterThanOrEqual(2 * RADIUS);
        expect(piece.y - site.y).toBeGreaterThanOrEqual(2 * RADIUS);
        expect(site.y + SITE.h - piece.y - PIECE_H).toBeGreaterThanOrEqual(2 * RADIUS);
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
    for (const { lines, decoys } of PUZZLES) {
      const longest = Math.max(...lines.map((line) => line.length));
      expect(longest).toBeLessThanOrEqual(32);
      for (const decoy of decoys) expect(decoy.length).toBeLessThanOrEqual(longest);
    }
  });
});
