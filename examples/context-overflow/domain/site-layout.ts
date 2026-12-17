// What a build site looks like before anyone shoves: its two kinds, where the method's rows lie and where its loose
// lines wait. All in art px.
import { looseLines, type Puzzle, PUZZLES, SLOT, WILD_PUZZLES } from "./puzzles";

export const PIECE_H = 20;
/** A character's advance in the site's code, half as wide again as in the blocks of code: this code has to be read. */
export const CHAR = 6;
/** Inside the method's slab: its slots lie `indent` px from its left edge, its text and the slots' numbers `pad / 2`. */
export const METHOD = { indent: 14, pad: 8 } as const;
/** The pad in the fence's top left corner: `ms` on it send every line home. */
export const RESET = { x: 10, y: 10, w: 48, h: 24, ms: 1500 } as const;

const EDGE = 4;
const TEXT_ROW = 18;
const SLOT_ROW = 26;
const SIDE_GAP = 20;
// The first and last loose line beside a wild method lie this far inside its top and bottom edge, so each goes straight
// across into a slot.
const INSET = 10;

/**
 * A kind of build site: its fence, when it opens (run time, ms), Hakui's pace while it shoves a line as a share of its
 * speed, and how long a failed build's error stands, ms.
 */
export type SiteKind = {
  name: "mild" | "wild";
  w: number;
  h: number;
  opens: { from: number; to: number };
  shove: number;
  errorMs: number;
  puzzles: readonly Puzzle[];
};

export const MILD: SiteKind = {
  name: "mild",
  w: 740,
  h: 300,
  opens: { from: 120_000, to: 360_000 },
  shove: 0.4,
  errorMs: 1400,
  puzzles: PUZZLES,
};

/** More lines to shove amid a later swarm, so a faster pace, and a longer error, which also names the punishment. */
export const WILD: SiteKind = {
  name: "wild",
  w: 840,
  h: 320,
  opens: { from: 600_000, to: 960_000 },
  shove: 0.75,
  errorMs: 2200,
  puzzles: WILD_PUZZLES,
};

/**
 * A puzzle's slab: the top of each row of its code and of each of its slots, and its lines' width: the longest one's, so
 * a width gives no order away.
 */
export function slabOf(puzzle: Puzzle) {
  const longest = (lines: readonly string[]) => Math.max(...lines.map((line) => line.length)) * CHAR;
  const pieceW = longest(looseLines(puzzle)) + METHOD.pad;
  const w = Math.max(pieceW + METHOD.indent, longest(puzzle.code.map((row) => row ?? ""))) + METHOD.pad;
  const rows: number[] = [];
  const slots: number[] = [];
  let y = EDGE;
  for (const row of puzzle.code) {
    rows.push(y);
    if (row === SLOT) slots.push(y);
    y += row === SLOT ? SLOT_ROW : TEXT_ROW;
  }
  return { w, h: y, pieceW, rows, slots };
}

export type Slab = ReturnType<typeof slabOf> & { x: number; y: number };

/** The slab in the middle of `kind`'s fence. */
export function placed(kind: SiteKind, puzzle: Puzzle): Slab {
  const slab = slabOf(puzzle);
  return { ...slab, x: (kind.w - slab.w) / 2, y: (kind.h - slab.h) / 2 };
}

/**
 * Where the loose lines wait inside the fence, so that none blocks another's way to the slots. Mild: two on each side of
 * the method, above and below its slots, and one under the slots' column. Wild: a column on each side of the method.
 */
export function homesOf(kind: SiteKind, slab: Slab, count: number) {
  const left = slab.x - SIDE_GAP - slab.pieceW;
  const right = slab.x + slab.w + SIDE_GAP;
  if (kind.name === "mild")
    return [
      { x: left, y: 50 },
      { x: left, y: 230 },
      { x: right, y: 50 },
      { x: right, y: 230 },
      { x: slab.x + METHOD.indent, y: 238 },
    ];
  const rows = Math.ceil(count / 2);
  const step = (slab.h - 2 * INSET - PIECE_H) / (rows - 1);
  return Array.from({ length: count }, (_, i) => ({
    x: i < rows ? left : right,
    y: slab.y + INSET + (i % rows) * step,
  }));
}
