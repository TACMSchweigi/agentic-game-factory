import type { Point } from "./cluster";
import { mix } from "./random";

/**
 * Legacy Java, one block each; design/art/blocks.ts colours it by its syntax. A slab has to fit its CELL less GAP on
 * each side: at most 63 characters wide and 17 lines high.
 */
export const CODE: readonly (readonly string[])[] = [
  ["@Override", "public int hashCode() {", "  return 42; // unique", "}"],
  ["for (int i = 0; i <= n; i++) {", "  total += prices.get(i);", "}", "return total;"],
  ["// do not touch", "private static void fix() {", "  Thread.sleep(3000);", "}"],
  ['if (name == "admin") {', "  grantAll(user);", "} else {", '  log.warn("who?");', "}"],
  ["try {", "  return cache.load(key);", "} catch (Exception e) {", "  return null;", "}"],
  ["class ManagerFactory {", "  Manager create() {", "    return new Manager(this);", "  }", "}"],
  ["System.gc(); // helps"],
  ["// one line, so it is fast", "users.stream().filter(User::active).map(User::id).toList();"],
  ["enum Bool {", "  TRUE,", "  FALSE,", "  FILE_NOT_FOUND;", "}"],
  [
    '@Deprecated(since = "1.4", forRemoval = true)',
    "public Map<String, List<Map<Integer, User>>> load(int id) {",
    "  return dao.loadAll(id, true, false, null, true);",
    "}",
  ],
  [
    "int tries = 0;",
    "while (true) {",
    "  try {",
    "    return call();",
    "  } catch (IOException e) {",
    "    if (++tries > 99) throw e;",
    "    // works on the second try",
    "  }",
    "}",
  ],
  [
    "switch (day) {",
    "  case 1:",
    '    return "MON";',
    "  case 2:",
    '    return "TUE";',
    "  case 3:",
    '    return "WED";',
    "  case 4:",
    '    return "THU";',
    "  case 5:",
    '    return "FRI";',
    "  case 6:",
    '    return "SAT";',
    "  default:",
    '    return "???";',
    "}",
  ],
  [
    "class Config {",
    "  private static volatile Config instance;",
    "",
    "  static Config get() {",
    "    if (instance == null) {",
    "      synchronized (Config.class) {",
    "        if (instance == null) {",
    "          instance = new Config();",
    "        }",
    "      }",
    "    }",
    "    return instance;",
    "  }",
    "}",
  ],
  [
    "public double price(Cart cart, User user) {",
    "  double sum = 0;",
    "  for (Item item : cart.items()) {",
    "    if (item != null) {",
    "      if (item.price() > 0) {",
    '        if (user.isVip() || user.name().equals("boss")) {',
    "          sum += item.price() / 2;",
    "        } else {",
    "          sum += item.price();",
    "        }",
    "      }",
    "    }",
    "  }",
    "  return sum; // rounding is fine",
    "}",
  ],
];

/** A character's advance, the line height, the line number column, the space around the code and the front side. */
export const SLAB = { char: 4, line: 8, gutter: 12, pad: 6, side: 8 } as const;
/** Each piece of CODE's slab, front side included, art px. */
export const SIZES = CODE.map((lines) => ({
  w: SLAB.gutter + 2 * SLAB.pad + Math.max(...lines.map((line) => line.length)) * SLAB.char,
  h: 2 * SLAB.pad + lines.length * SLAB.line + SLAB.side,
}));

/** x, y: the top left corner, art px; `code`: its index in CODE. */
export type Block = Box & { code: number };
type Box = { x: number; y: number; w: number; h: number };

/** The world's grid: at most one block stands in each cell, GAP or more inside its edges. */
export const CELL = { w: 320, h: 200 } as const;
// Wider than any enemy's radius, so a body touches only its own cell's block and fits between any two.
const GAP = 20;
const CHANCE = 0.5;
// No block within this many px of the start, where a run begins.
const CLEAR = 200;

/** Where blocks of code stand on the endless floor: a pure function of the run's seed, so walking back finds them again. */
export class Blocks {
  private readonly seed: number;
  private readonly found: Block = { x: 0, y: 0, w: 0, h: 0, code: 0 };
  /** The clearing a build site stands in, once clear() made it. */
  clearing: ReturnType<typeof clearedAt> | undefined;

  constructor(seed: number) {
    this.seed = seed;
  }

  /** Keeps the cells around x, y free of blocks from now on. */
  clear(x: number, y: number) {
    this.clearing = clearedAt(x, y);
  }

  /** The block in the cell that holds x, y, or undefined. Every call reuses one record, so a frame allocates nothing. */
  at(x: number, y: number) {
    const col = Math.floor(x / CELL.w);
    const row = Math.floor(y / CELL.h);
    const { clearing } = this;
    if (clearing && within(x, clearing.x, clearing.w) && within(y, clearing.y, clearing.h)) return undefined;
    const cell = this.seed ^ Math.imul(col, 0x9e3779b1) ^ Math.imul(row, 0x85ebca77);
    if (mix(cell) >= CHANCE) return undefined;
    const { found } = this;
    found.code = Math.floor(mix(cell + 1) * CODE.length);
    found.w = SIZES[found.code].w;
    found.h = SIZES[found.code].h;
    found.x = col * CELL.w + GAP + Math.floor(mix(cell + 2) * (CELL.w - 2 * GAP - found.w));
    found.y = row * CELL.h + GAP + Math.floor(mix(cell + 3) * (CELL.h - 2 * GAP - found.h));
    const dx = Math.max(found.x, -found.x - found.w, 0);
    const dy = Math.max(found.y, -found.y - found.h, 0);
    return dx * dx + dy * dy < CLEAR * CLEAR ? undefined : found;
  }

  /** Whether a block covers the point x, y. */
  covers(x: number, y: number) {
    const block = this.at(x, y);
    return !!block && x > block.x && x < block.x + block.w && y > block.y && y < block.y + block.h;
  }

  /** Moves a body of `radius` at `p` out of a block by the nearest edge; the axis it was moved on, or undefined. */
  push(p: Point, radius: number) {
    const block = this.at(p.x, p.y);
    return block && pushOut(p, radius, block);
  }

  /**
   * Walks a body of `radius` at `p` `step` px toward tx, ty. A block in between turns it along the block's edge, to
   * the corner with the shorter way around: straight on, it would stay behind the block for as long as Hakui does.
   */
  walk(p: Point, tx: number, ty: number, step: number, radius: number) {
    const { x, y } = p;
    const distance = Math.hypot(tx - x, ty - y) || 1;
    p.x += ((tx - x) / distance) * step;
    p.y += ((ty - y) / distance) * step;
    const axis = this.push(p, radius);
    if (!axis) return;
    const { found } = this;
    if (axis === "x" && beyond(p.x, tx, found.x, found.w)) p.y = y + step * way(y, ty, found.y, found.h);
    if (axis === "y" && beyond(p.y, ty, found.y, found.h)) p.x = x + step * way(x, tx, found.x, found.w);
  }
}

/** A build site's clearing, so there is room to walk around its fence. */
export const CLEARING = { w: 3 * CELL.w, h: 2 * CELL.h } as const;

/** The cells a build site clears around x, y. */
export function clearedAt(x: number, y: number) {
  const { w, h } = CLEARING;
  return {
    x: Math.round((x - w / 2) / CELL.w) * CELL.w,
    y: Math.round((y - h / 2) / CELL.h) * CELL.h,
    w,
    h,
  };
}

const within = (at: number, start: number, size: number) => at >= start && at < start + size;

export type Axis = "x" | "y";

/** Moves a body of `radius` at `p` out of `box` by the nearest edge; the axis it was moved on, or undefined. */
export function pushOut(p: Point, radius: number, box: Box): Axis | undefined {
  const left = p.x - box.x + radius;
  const right = box.x + box.w + radius - p.x;
  const top = p.y - box.y + radius;
  const bottom = box.y + box.h + radius - p.y;
  const x = Math.min(left, right);
  const y = Math.min(top, bottom);
  if (x <= 0 || y <= 0) return undefined;
  if (x < y) {
    p.x += left < right ? -left : right;
    return "x";
  }
  p.y += top < bottom ? -top : bottom;
  return "y";
}

/** Whether `target` is not on the side of the span from `start`, `size` long, on which `at` lies. */
const beyond = (at: number, target: number, start: number, size: number) =>
  at < start ? target > start : target < start + size;

/** 1 or -1: the way along the span from `start`, `size` long, that leads from `at` around its end to `target`. */
function way(at: number, target: number, start: number, size: number) {
  if (target <= start) return -1;
  if (target >= start + size) return 1;
  return at + target > 2 * start + size ? 1 : -1;
}
