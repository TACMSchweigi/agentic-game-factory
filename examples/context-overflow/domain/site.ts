import { type Axis, clearedAt, pushOut } from "./blocks";
import type { Point } from "./cluster";
import { compileError, looseLines, PUZZLES } from "./puzzles";

/** The fence around a build site, art px. */
export const SITE = { w: 740, h: 300 } as const;
export const PIECE_H = 20;
/** A character's advance in the site's code, half as wide again as in the blocks of code: this code has to be read. */
export const CHAR = 6;
/** The method's slab: its slots lie `indent` px inside it, one every `pitch` px, the first one `top` px down. */
export const METHOD = { indent: 14, top: 22, pitch: 26, pad: 8, h: 118 } as const;
/** The site opens at a random run time between these, ms. */
export const OPENS = { from: 120_000, to: 360_000 } as const;
/** Hakui's pace while it shoves a line, as a share of its speed. */
export const SHOVE = 0.4;
const SLOTS = 3;
// A line stops this far inside the fence, so Hakui's body (14 px) still fits behind it and no line gets stuck.
const MARGIN = 20;
// A line this close to a free slot snaps into it; y is half the slots' pitch, so a line shoved in always hits one.
const SNAP = { x: 8, y: METHOD.pitch / 2 } as const;
// Where the loose lines lie, so that none blocks another's way to any slot: two on each side of the method, above and
// below its slots, and one under the slots' column, which rises past the full slots to the first free one.
const SIDE_GAP = 20;
const HOMES = [
  { side: -1, y: 50 },
  { side: -1, y: 230 },
  { side: 1, y: 50 },
  { side: 1, y: 230 },
  { side: 0, y: 238 },
] as const;
// A failed build shows its error this long, then the lines take FLY_MS to fly back.
const ERROR_MS = 1400;
const FLY_MS = 350;

/**
 * A loose line: which of the puzzle's looseLines it is, its top left corner, its slot, or -1, where it lay at first, and
 * where it lay when the build failed.
 */
export type Piece = {
  line: number;
  x: number;
  y: number;
  w: number;
  h: number;
  slot: number;
  homeX: number;
  homeY: number;
  fromX: number;
  fromY: number;
};

/** Puzzle `i`'s method inside the fence, and its lines' width: the longest one's, so a width gives no order away. */
export function methodOf(i: number) {
  const puzzle = PUZZLES[i];
  const pieceW = Math.max(...looseLines(puzzle).map((line) => line.length)) * CHAR + METHOD.pad;
  const w = Math.max(pieceW + METHOD.indent, puzzle.head.length * CHAR) + METHOD.pad;
  return { x: (SITE.w - w) / 2, y: (SITE.h - METHOD.h) / 2, w, pieceW };
}

/**
 * A fenced build site: a Java method with three empty slots, and its lines lying loose among decoys. Hakui shoves
 * three in; the right ones in the right order build, any others fail and fly back. Nothing is solid until it opens.
 */
export class BuildSite {
  state: "waiting" | "open" | "failed" | "built" = "waiting";
  x = 0;
  y = 0;
  error = "";
  readonly openAt: number;
  readonly puzzle: number;
  readonly slab: Readonly<ReturnType<typeof methodOf>>;
  readonly pieces: Piece[] = [];
  private failedMs = 0;

  constructor(random: () => number) {
    this.openAt = OPENS.from + random() * (OPENS.to - OPENS.from);
    this.puzzle = Math.floor(random() * PUZZLES.length);
    this.slab = methodOf(this.puzzle);
    const loose = looseLines(PUZZLES[this.puzzle]).map((_, line) => line);
    const { x, w, pieceW } = this.slab;
    for (const { side, y } of HOMES) {
      const [line] = loose.splice(Math.floor(random() * loose.length), 1);
      const homeX = side < 0 ? x - SIDE_GAP - pieceW : side > 0 ? x + w + SIDE_GAP : x + METHOD.indent;
      const at = { x: 0, y: 0, homeX, homeY: y, fromX: 0, fromY: 0 };
      this.pieces.push({ line, w: pieceW, h: PIECE_H, slot: -1, ...at });
    }
  }

  /** Opens in the clearing around x, y. */
  open(x: number, y: number) {
    const clearing = clearedAt(x, y);
    this.x = clearing.x + (clearing.w - SITE.w) / 2;
    this.y = clearing.y + (clearing.h - SITE.h) / 2;
    for (const piece of this.pieces) {
      piece.x = piece.homeX += this.x;
      piece.y = piece.homeY += this.y;
    }
    this.state = "open";
  }

  get pieceW() {
    return this.slab.pieceW;
  }
  get slotX() {
    return this.x + this.slab.x + METHOD.indent;
  }
  slotY(slot: number) {
    return this.y + this.slab.y + METHOD.top + slot * METHOD.pitch;
  }
  get filled() {
    let n = 0;
    for (const piece of this.pieces) if (piece.slot >= 0) n++;
    return n;
  }

  /** Lets a body of `radius` walk into the loose lines: each gives way by up to `step` px and holds it for the rest. */
  shove(body: Point, radius: number, step: number) {
    if (this.state !== "open") return;
    for (const piece of this.pieces) {
      if (piece.slot >= 0) continue;
      const { x, y } = body;
      const axis = pushOut(body, radius, piece);
      if (!axis) continue;
      const into = axis === "x" ? x - body.x : y - body.y;
      body[axis] += this.slide(piece, axis, Math.max(-step, Math.min(step, into)));
      this.snap(piece);
    }
    if (this.filled === SLOTS) this.compile();
  }

  /** Runs a failed build: its error stands a while, then every line flies back to where it lay at first. */
  tick(ms: number) {
    if (this.state !== "failed") return;
    this.failedMs += ms;
    const left = Math.max(0, 1 - Math.max(0, this.failedMs - ERROR_MS) / FLY_MS);
    for (const piece of this.pieces) {
      piece.x = piece.homeX + (piece.fromX - piece.homeX) * left;
      piece.y = piece.homeY + (piece.fromY - piece.homeY) * left;
    }
    if (left > 0) return;
    for (const piece of this.pieces) piece.slot = -1;
    this.state = "open";
  }

  /** Moves `piece` `by` px along `axis` inside the fence, or not at all into another loose line; the px it moved. */
  private slide(piece: Piece, axis: Axis, by: number) {
    const from = piece[axis];
    const start = this[axis] + MARGIN;
    const end = this[axis] + (axis === "x" ? SITE.w - this.pieceW : SITE.h - PIECE_H) - MARGIN;
    piece[axis] = Math.max(start, Math.min(end, from + by));
    for (const other of this.pieces)
      if (
        other !== piece &&
        other.slot < 0 &&
        Math.abs(other.x - piece.x) < this.pieceW &&
        Math.abs(other.y - piece.y) < PIECE_H
      )
        piece[axis] = from;
    return piece[axis] - from;
  }

  private snap(piece: Piece) {
    if (Math.abs(piece.x - this.slotX) > SNAP.x) return;
    for (let slot = 0; slot < SLOTS; slot++) {
      if (Math.abs(piece.y - this.slotY(slot)) > SNAP.y || this.taken(slot)) continue;
      piece.slot = slot;
      piece.x = this.slotX;
      piece.y = this.slotY(slot);
      return;
    }
  }

  private taken(slot: number) {
    for (const piece of this.pieces) if (piece.slot === slot) return true;
    return false;
  }

  private compile() {
    const order: number[] = [];
    for (const piece of this.pieces) {
      if (piece.slot >= 0) order[piece.slot] = piece.line;
      piece.fromX = piece.x;
      piece.fromY = piece.y;
    }
    const error = compileError(order);
    this.state = error ? "failed" : "built";
    this.error = error ?? "";
    this.failedMs = 0;
  }
}
