/** Marks a row of a puzzle's code where a line is missing. */
export const SLOT = null;

/**
 * A Java method with lines missing: its `code` row by row, with a SLOT for each of `lines`, which go in from the top.
 * The decoys look right and some of them compile, but with any of them the method does the wrong thing.
 */
export type Puzzle = {
  name: string;
  code: readonly (string | typeof SLOT)[];
  lines: readonly string[];
  decoys: readonly string[];
};

const around = (head: string) => [head, SLOT, SLOT, SLOT, "}"];

/** The first line declares the variable the other two use, and the last one returns it. */
export const PUZZLES: readonly Puzzle[] = [
  {
    name: "sum",
    code: around("int sum(List<Integer> prices) {"),
    lines: ["int total = 0;", "for (int p : prices) total += p;", "return total;"],
    decoys: ["for (int p : prices) total = p;", "return prices.size();"],
  },
  {
    name: "greet",
    code: around("String greet(User user) {"),
    lines: ["String text = user.name();", 'text = "Hi " + text;', "return text;"],
    decoys: ['text = "Hi " + user;', '"Hi ".concat(text);'],
  },
  {
    name: "dayAfter",
    code: around("int dayAfter(int day) {"),
    lines: ["int next = day + 1;", "if (next > 7) next = 1;", "return next;"],
    decoys: ["if (day > 7) next = 1;", "return next % 7;"],
  },
  {
    name: "withTax",
    code: around("double withTax(Cart cart) {"),
    lines: ["double sum = cart.sum();", "sum += tax(sum);", "return sum;"],
    decoys: ["sum = tax(sum);", "return cart.sum();"],
  },
];

/** The wild site's unfinished algorithms: exactly one way to fill their slots gives the right results. */
export const WILD_PUZZLES: readonly Puzzle[] = [
  {
    name: "gcd",
    code: ["int gcd(int a, int b) {", "  while (b != 0) {", SLOT, SLOT, SLOT, "  }", SLOT, "}"],
    lines: ["int rest = a % b;", "a = b;", "b = rest;", "return a;"],
    decoys: ["b = a % b;"],
  },
  {
    name: "find",
    code: [
      "int find(int[] a, int x) {",
      SLOT,
      "  while (lo <= hi) {",
      SLOT,
      "    if (a[mid] == x) return mid;",
      SLOT,
      SLOT,
      "  }",
      SLOT,
      "}",
    ],
    lines: [
      "int lo = 0, hi = a.length - 1;",
      "int mid = (lo + hi) / 2;",
      "if (a[mid] < x) lo = mid + 1;",
      "else hi = mid - 1;",
      "return -1;",
    ],
    decoys: ["else hi = mid;"],
  },
  {
    name: "sort",
    code: ["void sort(int[] a) {", SLOT, SLOT, SLOT, SLOT, SLOT, SLOT, "      }", "    }", "  }", "}"],
    lines: [
      "for (int n = a.length; n > 1; n--) {",
      "for (int i = 1; i < n; i++) {",
      "int t = a[i];",
      "if (a[i - 1] > t) {",
      "a[i] = a[i - 1];",
      "a[i - 1] = t;",
    ],
    decoys: ["a[i - 1] = a[i];"],
  },
  {
    name: "reverse",
    code: ["Node reverse(Node head) {", SLOT, SLOT, SLOT, SLOT, SLOT, SLOT, "  }", SLOT, "}"],
    lines: [
      "Node prev = null;",
      "while (head != null) {",
      "Node next = head.next;",
      "head.next = prev;",
      "prev = head;",
      "head = next;",
      "return prev;",
    ],
    decoys: ["return head;"],
  },
];

/** Every loose line of a puzzle: the ones it needs in order, then the decoys. */
export const looseLines = ({ lines, decoys }: Puzzle) => [...lines, ...decoys];

/** How many slots, filled in `order`, hold a line that belongs elsewhere or nowhere. */
export const wrongLines = (order: readonly number[]) => order.filter((line, slot) => line !== slot).length;

/**
 * What a build says to the loose lines of one of PUZZLES in `order`: javac's first error, the failing test of a method
 * that compiles but does the wrong thing, or undefined for the right one.
 */
export function buildError(puzzle: Puzzle, order: readonly number[]) {
  const all = looseLines(puzzle);
  const lines = order.map((line) => all[line]);
  const [, name] = puzzle.lines[0].split(" ");
  const variable = new RegExp(String.raw`(?<!\.)\b${name}\b`);
  const known = order.includes(0) ? order.indexOf(0) : lines.length;
  if (lines.some((line, i) => i < known && variable.test(line))) return "ERROR: CANNOT FIND SYMBOL";
  const end = lines.findIndex((line) => line.startsWith("return "));
  if (end < 0) return "ERROR: MISSING RETURN STATEMENT";
  if (end < lines.length - 1) return "ERROR: UNREACHABLE STATEMENT";
  return wrongLines(order) ? "TEST FAILED: WRONG RESULT" : undefined;
}
