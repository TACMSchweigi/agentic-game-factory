/**
 * A Java method with three lines missing. The first one declares the variable the other two use, and the last one
 * returns it. The decoys look right and some of them compile, but with any of them the method does the wrong thing.
 */
export type Puzzle = {
  head: string;
  lines: readonly [string, string, string];
  decoys: readonly [string, string];
};

export const PUZZLES: readonly Puzzle[] = [
  {
    head: "int sum(List<Integer> prices) {",
    lines: ["int total = 0;", "for (int p : prices) total += p;", "return total;"],
    decoys: ["for (int p : prices) total = p;", "return prices.size();"],
  },
  {
    head: "String greet(User user) {",
    lines: ["String text = user.name();", 'text = "Hi " + text;', "return text;"],
    decoys: ['text = "Hi " + user;', '"Hi ".concat(text);'],
  },
  {
    head: "int dayAfter(int day) {",
    lines: ["int next = day + 1;", "if (next > 7) next = 1;", "return next;"],
    decoys: ["if (day > 7) next = 1;", "return next % 7;"],
  },
  {
    head: "double withTax(Cart cart) {",
    lines: ["double sum = cart.sum();", "sum += tax(sum);", "return sum;"],
    decoys: ["sum = tax(sum);", "return cart.sum();"],
  },
];

/** Every loose line of a puzzle: the ones it needs in order, then the decoys. */
export const looseLines = ({ lines, decoys }: Puzzle) => [...lines, ...decoys];

/**
 * What a build says to a puzzle's loose lines in `order`: javac's first error, the failing test of a method that
 * compiles but does the wrong thing, or undefined for the right one.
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
  return order.every((line, i) => line === i) ? undefined : "TEST FAILED: WRONG RESULT";
}
