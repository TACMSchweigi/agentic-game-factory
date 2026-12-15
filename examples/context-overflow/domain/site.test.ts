import { describe, expect, it } from "vitest";
import { Blocks, CELL } from "./blocks";
import { PUZZLES } from "./puzzles";
import { BuildSite, OPENS, type Piece, PIECE_H, SITE } from "./site";

const RADIUS = 7;
const STEP = 1;
const ORDERS = [
  [0, 1, 2],
  [0, 2, 1],
  [1, 0, 2],
  [1, 2, 0],
  [2, 0, 1],
  [2, 1, 0],
];

function opened(roll = 0) {
  const site = new BuildSite(() => roll);
  site.open(1000, 600);
  return site;
}

/** Walks a body `step` px a frame along dx, dy against the site until `done`; false when it never is. */
function walk(site: BuildSite, body: { x: number; y: number }, [dx, dy]: number[], done: () => boolean) {
  for (let frame = 0; frame < 2000 && !done(); frame++) {
    body.x += dx * STEP;
    body.y += dy * STEP;
    site.shove(body, RADIUS, STEP * 0.4);
  }
  return done();
}

/** Shoves `piece` level with slot `slot`, then right until it snaps in. */
function deliver(site: BuildSite, piece: Piece, slot: number) {
  const target = site.slotY(slot);
  const down = piece.y < target ? 1 : -1;
  const above = {
    x: piece.x + site.pieceW / 2,
    y: piece.y + PIECE_H / 2 - down * (PIECE_H / 2 + RADIUS + 1),
  };
  expect(walk(site, above, [0, down], () => Math.abs(piece.y - target) < 2)).toBe(true);
  const left = { x: piece.x - RADIUS - 1, y: piece.y + PIECE_H / 2 };
  expect(walk(site, left, [1, 0], () => piece.slot === slot)).toBe(true);
}

/** Delivers the lines so that slot i holds line order[i], the middle one first: it blocks the others' way. */
function build(site: BuildSite, order: readonly number[]) {
  const pieces = [...site.pieces].sort(
    (a, b) => Math.abs(a.y - site.slotY(1)) - Math.abs(b.y - site.slotY(1)),
  );
  for (const piece of pieces) deliver(site, piece, order.indexOf(piece.line));
}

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
});

describe("shoving", () => {
  it("moves a line at the shove's pace and holds the body behind it", () => {
    const site = opened();
    const [piece] = site.pieces;
    const from = piece.x;
    const body = { x: piece.x - RADIUS, y: piece.y + PIECE_H / 2 };
    body.x += 2;
    site.shove(body, RADIUS, 0.8);
    expect(piece.x - from).toBeCloseTo(0.8);
    expect(body.x).toBeCloseTo(piece.x - RADIUS);
  });

  it("never moves a line for a body that does not walk", () => {
    const site = opened();
    const [piece] = site.pieces;
    const from = piece.x;
    const body = { x: piece.x - RADIUS + 3, y: piece.y + PIECE_H / 2 };
    site.shove(body, RADIUS, 0);
    expect(piece.x).toBe(from);
    expect(body.x).toBe(piece.x - RADIUS);
  });

  it("stops a line short of the fence, so Hakui still fits behind it", () => {
    for (const [dx, dy] of [
      [-1, 0],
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
        expect(piece.y - site.y).toBeGreaterThanOrEqual(2 * RADIUS);
        expect(site.y + SITE.h - piece.y - PIECE_H).toBeGreaterThanOrEqual(2 * RADIUS);
      }
    }
  });

  it("never shoves one line into another", () => {
    const site = opened();
    const [top, middle] = [...site.pieces].sort((a, b) => a.y - b.y);
    const body = { x: Math.max(top.x, middle.x) + 20, y: top.y - RADIUS };
    walk(site, body, [0, 1], () => false);
    expect(top.y + PIECE_H).toBeLessThanOrEqual(middle.y);
    expect(middle.y - top.y - PIECE_H).toBeLessThan(2);
  });
});

describe("compiling", () => {
  // One roll per puzzle, which also lays the lines out in another order each.
  const rolls = PUZZLES.map((_, i) => (i + 0.5) / PUZZLES.length);

  it("builds in the right order, for every puzzle", () => {
    for (const roll of rolls) {
      const site = opened(roll);
      build(site, [0, 1, 2]);
      expect(site.state).toBe("built");
    }
  });

  it("builds in no other order, names javac's error and puts the lines back", () => {
    for (const roll of rolls)
      for (const order of ORDERS.slice(1)) {
        const site = opened(roll);
        const before = site.pieces.map(({ x, y }) => ({ x, y }));
        build(site, order);
        expect(site.state).toBe("failed");
        expect(site.error).toBe(order[0] === 0 ? "UNREACHABLE STATEMENT" : "CANNOT FIND SYMBOL");
        for (let ms = 0; ms < 3000; ms += 16) site.tick(16);
        expect(site.state).toBe("open");
        expect(site.pieces.map(({ x, y }) => ({ x, y }))).toEqual(before);
        build(site, [0, 1, 2]);
        expect(site.state, "a second try can still succeed").toBe("built");
      }
  });

  it("compiles nothing while a slot is empty", () => {
    const site = opened();
    const middle = [...site.pieces].sort((a, b) => a.y - b.y)[1];
    deliver(site, middle, 0);
    expect(site.state).toBe("open");
  });
});
