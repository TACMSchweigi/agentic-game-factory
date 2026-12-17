import { type Axis, clearedAt, pushOut } from "./blocks";
import type { Point } from "./cluster";
import { buildError, looseLines, type Puzzle, wrongLines } from "./puzzles";
import { homesOf, METHOD, MILD, PIECE_H, placed, RESET, type SiteKind, type Slab, WILD } from "./site-layout";

// A line stops this far inside the fence, so Hakui's body (14 px) still fits behind it and no line gets stuck.
const MARGIN = 20;
// A line that touches the method this close to the slots' column, px, goes into the next free slot.
const SNAP = 24;
// After a failed build's error, or a reset, the lines take this long to fly home.
const FLY_MS = 350;

/**
 * A loose line: which of the puzzle's looseLines it is, its top left corner, its slot, or -1, where it lay at first, and
 * where it flies home from.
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

/**
 * A fenced build site: a Java method with empty slots, and its lines lying loose among decoys. Hakui shoves lines in,
 * which fill the slots from the top; the right ones in the right order build, any others fail and fly home.
 * Nothing is solid until it opens.
 */
export class BuildSite {
  state: "waiting" | "open" | "failed" | "reset" | "built" = "waiting";
  x = 0;
  y = 0;
  error = "";
  readonly openAt: number;
  readonly kind: SiteKind;
  readonly puzzle: Puzzle;
  readonly slab: Readonly<Slab>;
  readonly pieces: Piece[] = [];
  // How long the lines have been flying home; below 0 an error still stands.
  private flownMs = 0;
  private stoodMs = 0;

  constructor(random: () => number, kind = MILD) {
    const { opens, puzzles } = kind;
    this.kind = kind;
    this.openAt = opens.from + random() * (opens.to - opens.from);
    this.puzzle = puzzles[Math.floor(random() * puzzles.length)];
    this.slab = placed(kind, this.puzzle);
    const loose = looseLines(this.puzzle).map((_, line) => line);
    for (const { x, y } of homesOf(kind, this.slab, loose.length)) {
      const [line] = loose.splice(Math.floor(random() * loose.length), 1);
      const at = { x: 0, y: 0, homeX: x, homeY: y, fromX: 0, fromY: 0 };
      this.pieces.push({ line, w: this.slab.pieceW, h: PIECE_H, slot: -1, ...at });
    }
  }

  /** Opens in the clearing around x, y. */
  open(x: number, y: number) {
    const clearing = clearedAt(x, y);
    this.x = clearing.x + (clearing.w - this.kind.w) / 2;
    this.y = clearing.y + (clearing.h - this.kind.h) / 2;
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
    return this.y + this.slab.y + this.slab.slots[slot];
  }
  get filled() {
    let n = 0;
    for (const piece of this.pieces) if (piece.slot >= 0) n++;
    return n;
  }

  /** How far a reset has come, 0 to 1. */
  get resetting() {
    return Math.min(1, this.stoodMs / RESET.ms);
  }

  /**
   * Lets a body of `radius` that has just walked dx, dy into the loose lines: each gives way at the kind's share of its pace
   * and holds it for the rest. Walking diagonally, the body drags the line along its edge too.
   */
  shove(body: Point, radius: number, dx: number, dy: number) {
    if (this.state !== "open") return;
    for (const piece of this.pieces) {
      if (piece.slot >= 0) continue;
      const { x, y } = body;
      const axis = pushOut(body, radius, piece);
      if (!axis) continue;
      const into = axis === "x" ? x - body.x : y - body.y;
      const step = Math.abs(axis === "x" ? dx : dy) * this.kind.shove;
      body[axis] += this.slide(piece, axis, Math.max(-step, Math.min(step, into)));
      const along = axis === "x" ? dy : dx;
      if (step && along) this.drag(body, piece, axis === "x" ? "y" : "x", along);
      this.snap(piece);
    }
    if (this.filled === this.slab.slots.length) this.compile();
  }

  /** Counts `ms` of Hakui standing at x, y toward a reset; true when that sends the lines home. */
  stand(x: number, y: number, ms: number) {
    const onPad =
      Math.abs(x - this.x - RESET.x - RESET.w / 2) <= RESET.w / 2 &&
      Math.abs(y - this.y - RESET.y - RESET.h / 2) <= RESET.h / 2;
    this.stoodMs = onPad && this.state === "open" && this.moved ? this.stoodMs + ms : 0;
    if (this.stoodMs < RESET.ms) return false;
    this.flyHome("reset", 0);
    return true;
  }

  /** Flies the lines home after a reset, or once a failed build's error has stood a while. */
  tick(ms: number) {
    if (this.state !== "failed" && this.state !== "reset") return;
    this.flownMs += ms;
    const left = Math.max(0, 1 - Math.max(0, this.flownMs) / FLY_MS);
    for (const piece of this.pieces) {
      piece.x = piece.homeX + (piece.fromX - piece.homeX) * left;
      piece.y = piece.homeY + (piece.fromY - piece.homeY) * left;
    }
    if (left > 0) return;
    for (const piece of this.pieces) piece.slot = -1;
    this.state = "open";
  }

  private get moved() {
    for (const piece of this.pieces) if (piece.x !== piece.homeX || piece.y !== piece.homeY) return true;
    return false;
  }

  private flyHome(state: "failed" | "reset", flownMs: number) {
    this.state = state;
    this.flownMs = flownMs;
    this.stoodMs = 0;
    for (const piece of this.pieces) {
      piece.fromX = piece.x;
      piece.fromY = piece.y;
    }
  }

  /** Drags `piece` along the edge that `body`, which walked `walked` px that way, leans on; a stuck one lets it slip. */
  private drag(body: Point, piece: Piece, axis: Axis, walked: number) {
    const by = this.slide(piece, axis, walked * this.kind.shove);
    if (by) body[axis] += by - walked;
  }

  /** Moves `piece` `by` px along `axis` inside the fence, or not at all into another loose line; the px it moved. */
  private slide(piece: Piece, axis: Axis, by: number) {
    const from = piece[axis];
    const start = this[axis] + MARGIN;
    const end = this[axis] + (axis === "x" ? this.kind.w - this.pieceW : this.kind.h - PIECE_H) - MARGIN;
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
    const next = this.filled;
    if (next === this.slab.slots.length || Math.abs(piece.x - this.slotX) > SNAP) return;
    const top = this.y + this.slab.y;
    if (piece.y + PIECE_H <= top || piece.y >= top + this.slab.h) return;
    piece.slot = next;
    piece.x = this.slotX;
    piece.y = this.slotY(next);
  }

  private compile() {
    const order: number[] = [];
    for (const piece of this.pieces) if (piece.slot >= 0) order[piece.slot] = piece.line;
    this.error = (this.kind === WILD ? wildError(order) : buildError(this.puzzle, order)) ?? "";
    if (this.error) this.flyHome("failed", -this.kind.errorMs);
    else this.state = "built";
  }
}

// With up to 8 loose lines javac's own error would say too little: how many slots are wrong narrows the order down.
function wildError(order: readonly number[]) {
  const wrong = wrongLines(order);
  return wrong ? `BUILD FAILED: ${wrong} ${wrong === 1 ? "LINE" : "LINES"} IN THE WRONG SLOT` : undefined;
}
