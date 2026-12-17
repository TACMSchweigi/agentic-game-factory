import { describe, expect, it } from "vitest";
import { buildError } from "./puzzles";
import { build, deliver, opened, RADIUS, ROLLS, wait, walk } from "./site.autopilot";
import type { BuildSite } from "./site";
import { MILD, PIECE_H, RESET, WILD } from "./site-layout";

const LOOSE = [0, 1, 2, 3, 4];
// Every wrong way to fill the three slots from the three lines and two decoys.
const WRONG = LOOSE.flatMap((a) => LOOSE.flatMap((b) => LOOSE.map((c) => [a, b, c]))).filter(
  (order) => new Set(order).size === 3 && order.join() !== "0,1,2",
);

const bottomEdge = (site: BuildSite) => site.y + site.slab.y + site.slab.h - 1;
const layout = (site: BuildSite) => site.pieces.map(({ x, y, slot }) => ({ x, y, slot }));

describe("compiling", () => {
  it("builds in the right order, for every puzzle", () => {
    for (const roll of ROLLS) {
      const site = opened(roll);
      build(site, [0, 1, 2]);
      expect(site.state).toBe("built");
    }
  });

  it("builds in no other order and with no decoy, names the error and puts the lines back", () => {
    for (const roll of ROLLS)
      for (const order of WRONG) {
        const site = opened(roll);
        const before = site.pieces.map(({ x, y }) => ({ x, y }));
        build(site, order);
        expect(site.state).toBe("failed");
        expect(site.error).toBe(buildError(site.puzzle, order));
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
    deliver(site, site.pieces[0]);
    expect(site.state).toBe("open");
  });
});

describe("a wild build", () => {
  const inOrder = (site: BuildSite) => site.puzzle.lines.map((_, line) => line);

  it("succeeds in the right order, wherever each line lies", () => {
    for (const roll of ROLLS) {
      const site = opened(roll, WILD);
      build(site, inOrder(site));
      expect(site.state).toBe("built");
    }
  });

  it("counts the lines in a wrong slot, a decoy too, then puts them back for another try", () => {
    for (const roll of ROLLS) {
      const site = opened(roll, WILD);
      const before = layout(site);
      const right = inOrder(site);
      const decoy = right.length;
      for (const [order, wrong] of [
        [[1, 0, ...right.slice(2)], "2 LINES"],
        [[decoy, ...right.slice(1)], "1 LINE"],
      ] as const) {
        build(site, order);
        expect([site.state, site.error]).toEqual(["failed", `BUILD FAILED: ${wrong} IN THE WRONG SLOT`]);
        wait(site, 3000);
        expect(layout(site)).toEqual(before);
      }
      build(site, right);
      expect(site.state).toBe("built");
    }
  });
});

describe("the slots", () => {
  it("takes a line that only touches the method's top or bottom edge", () => {
    for (const edge of [(site: BuildSite) => site.y + site.slab.y - PIECE_H + 1, bottomEdge]) {
      const site = opened();
      const [piece] = site.pieces;
      piece.y = edge(site);
      const body = { x: piece.x - RADIUS - 1, y: piece.y + PIECE_H / 2 };
      expect(walk(site, body, [1, 0], () => piece.slot === 0)).toBe(true);
    }
  });

  it("puts the first line into the first slot, wherever it comes in", () => {
    for (let first = 0; first < 5; first++) {
      const site = opened();
      const piece = site.pieces[first];
      deliver(site, piece);
      expect([piece.slot, piece.x, piece.y]).toEqual([0, site.slotX, site.slotY(0)]);
      const next = site.pieces[(first + 1) % 5];
      deliver(site, next);
      expect(next.slot).toBe(1);
    }
  });
});

describe("the reset pad", () => {
  const on = (site: BuildSite) => [site.x + RESET.x + RESET.w / 2, site.y + RESET.y + RESET.h / 2] as const;

  it("sends every line home after 1.5 s on it, without an error", () => {
    const site = opened();
    const before = layout(site);
    build(site, [2, 4]);
    expect(site.stand(...on(site), 1400)).toBe(false);
    expect(site.stand(...on(site), 100)).toBe(true);
    expect([site.state, site.error]).toEqual(["reset", ""]);
    wait(site, 400);
    expect(site.state).toBe("open");
    expect(layout(site)).toEqual(before);
    build(site, [0, 1, 2]);
    expect(site.state).toBe("built");
  });

  it("starts over when Hakui steps off", () => {
    const site = opened();
    build(site, [2]);
    site.stand(...on(site), 1400);
    site.stand(site.x + MILD.w / 2, site.y + 40, 16);
    expect(site.stand(...on(site), 1400)).toBe(false);
  });

  it("does nothing while every line lies at home", () => {
    const site = opened();
    expect(site.stand(...on(site), 5000)).toBe(false);
    expect(site.resetting).toBe(0);
  });

  it("lies clear of where Hakui stands to shove a line from home", () => {
    for (const [kind, roll] of [MILD, WILD].flatMap((each) => ROLLS.map((at) => [each, at] as const))) {
      const site = opened(roll, kind);
      for (const { x, y } of site.pieces) {
        expect(y - RADIUS).toBeGreaterThan(site.y + RESET.y + RESET.h);
        expect(x).toBeGreaterThan(site.x + 2 * RADIUS);
      }
    }
  });
});
