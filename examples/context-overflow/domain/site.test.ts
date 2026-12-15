import { describe, expect, it } from "vitest";
import { Blocks, CELL } from "./blocks";
import { PUZZLES } from "./puzzles";
import { BuildSite, OPENS, type Piece, PIECE_H, SITE } from "./site";

const RADIUS = 7;
const STEP = 1;
const RIGHT = "0,1,2";
const LOOSE = [0, 1, 2, 3, 4];
// Every wrong way to fill the three slots from the three lines and two decoys.
const WRONG = LOOSE.flatMap((a) => LOOSE.flatMap((b) => LOOSE.map((c) => [a, b, c]))).filter(
  (order) => new Set(order).size === 3 && order.join() !== RIGHT,
);
// One roll per puzzle, which also lays the lines out in another order each.
const ROLLS = PUZZLES.map((_, i) => (i + 0.5) / PUZZLES.length);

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

/** Shoves `piece` into `slot`: the one below the slots straight up, any other level with the slot, then sideways. */
function deliver(site: BuildSite, piece: Piece, slot: number) {
  const target = site.slotY(slot);
  const below = piece.x === site.slotX;
  const down = piece.y < target ? 1 : -1;
  const behind = {
    x: piece.x + site.pieceW / 2,
    y: piece.y + PIECE_H / 2 - down * (PIECE_H / 2 + RADIUS + 1),
  };
  const there = () => (below ? piece.slot === slot : Math.abs(piece.y - target) < 2);
  expect(walk(site, behind, [0, down], there)).toBe(true);
  if (below) return;
  const right = piece.x < site.slotX ? 1 : -1;
  const beside = {
    x: piece.x + site.pieceW / 2 - right * (site.pieceW / 2 + RADIUS + 1),
    y: piece.y + PIECE_H / 2,
  };
  expect(walk(site, beside, [right, 0], () => piece.slot === slot)).toBe(true);
}

/** Delivers the lines so that slot i holds line order[i], the one below the slots last: it rises past full ones. */
function build(site: BuildSite, order: readonly number[]) {
  const pieces = site.pieces.filter((piece) => order.includes(piece.line));
  pieces.sort((a, b) => Number(a.x === site.slotX) - Number(b.x === site.slotX));
  for (const piece of pieces) deliver(site, piece, order.indexOf(piece.line));
}

function wait(site: BuildSite, ms: number) {
  for (let t = 0; t < ms; t += 16) site.tick(16);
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

describe("compiling", () => {
  it("builds in the right order, for every puzzle", () => {
    for (const roll of ROLLS) {
      const site = opened(roll);
      build(site, [0, 1, 2]);
      expect(site.state).toBe("built");
    }
  });

  it("builds in no other order and with no decoy, names javac's error and puts the lines back", () => {
    for (const roll of ROLLS)
      for (const order of WRONG) {
        const site = opened(roll);
        const before = site.pieces.map(({ x, y }) => ({ x, y }));
        build(site, order);
        expect(site.state).toBe("failed");
        expect(site.error).toBe(order.join() === "0,2,1" ? "UNREACHABLE STATEMENT" : "CANNOT FIND SYMBOL");
        wait(site, 3000);
        expect(site.state).toBe("open");
        expect(site.pieces.map(({ x, y }) => ({ x, y }))).toEqual(before);
        build(site, [0, 1, 2]);
        expect(site.state, "a second try can still succeed").toBe("built");
      }
  });

  it("puts a line that never reached a slot back too, so none lands on it", () => {
    const site = opened();
    const spare = site.pieces.find((piece) => piece.line > 2 && piece.x !== site.slotX)!;
    const home = { x: spare.x, y: spare.y };
    const away = home.y > site.slotY(1) ? 1 : -1;
    const body = { x: spare.x + site.pieceW / 2, y: spare.y + PIECE_H / 2 - away * (PIECE_H / 2 + RADIUS) };
    walk(site, body, [0, away], () => Math.abs(spare.y - home.y) > 8);
    expect(spare.y).not.toBe(home.y);
    build(site, [1, 0, 2]);
    expect(site.state).toBe("failed");
    wait(site, 3000);
    expect({ x: spare.x, y: spare.y }).toEqual(home);
  });

  it("compiles nothing while a slot is empty", () => {
    const site = opened();
    deliver(site, site.pieces[0], 0);
    expect(site.state).toBe("open");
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
