/**
 * A Java method with three lines missing. The first one declares the variable the other two use, and the last one
 * returns it, so exactly one order compiles.
 */
export type Puzzle = { head: string; lines: readonly [string, string, string] };

export const PUZZLES: readonly Puzzle[] = [
  {
    head: "int sum(List<Integer> prices) {",
    lines: ["int total = 0;", "for (int p : prices) total += p;", "return total;"],
  },
  {
    head: "String greet(User user) {",
    lines: ["String text = user.name();", 'text = "Hi " + text;', "return text;"],
  },
  {
    head: "int dayAfter(int day) {",
    lines: ["int next = day + 1;", "if (next > 7) next = 1;", "return next;"],
  },
  {
    head: "double withTax(Cart cart) {",
    lines: ["double sum = cart.sum();", "sum += tax(sum);", "return sum;"],
  },
];

/** javac's answer to the lines in `order`, or undefined where they compile. */
export function compileError(order: readonly number[]) {
  if (order[0] !== 0) return "CANNOT FIND SYMBOL";
  return order[1] === 1 ? undefined : "UNREACHABLE STATEMENT";
}
