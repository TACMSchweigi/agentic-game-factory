/**
 * A Java method with three lines missing. The first one declares the variable the other two use, and the last one
 * returns it, so exactly one order compiles. The decoys have nothing to do with the method: each uses a name it does
 * not know.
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
    decoys: ["while (door.isOpen()) knock();", "pizza.add(pineapple);"],
  },
  {
    head: "String greet(User user) {",
    lines: ["String text = user.name();", 'text = "Hi " + text;', "return text;"],
    decoys: ["volcano.erupt(3);", "return moon.distance();"],
  },
  {
    head: "int dayAfter(int day) {",
    lines: ["int next = day + 1;", "if (next > 7) next = 1;", "return next;"],
    decoys: ['cat.setName("Friday");', "return printer.ink();"],
  },
  {
    head: "double withTax(Cart cart) {",
    lines: ["double sum = cart.sum();", "sum += tax(sum);", "return sum;"],
    decoys: ["penguins.forEach(fly);", "int day = moon.phase();"],
  },
];

/** Every loose line of a puzzle: the ones it needs in order, then the decoys. */
export const looseLines = ({ lines, decoys }: Puzzle) => [...lines, ...decoys];

/** javac's answer to the loose lines in `order`, or undefined where they compile. */
export function compileError(order: readonly number[]) {
  if (order[0] !== 0 || order.some((line) => line > 2)) return "CANNOT FIND SYMBOL";
  return order[1] === 1 ? undefined : "UNREACHABLE STATEMENT";
}
