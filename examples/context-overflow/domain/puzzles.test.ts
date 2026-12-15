import { expect, it } from "vitest";
import { buildError, PUZZLES } from "./puzzles";

const [sum, greet, dayAfter, withTax] = PUZZLES;

it("builds only the right lines in the right order", () => {
  for (const puzzle of PUZZLES) expect(buildError(puzzle, [0, 1, 2])).toBeUndefined();
});

it("names javac's error for what does not compile", () => {
  expect(buildError(sum, [1, 0, 2])).toBe("ERROR: CANNOT FIND SYMBOL");
  expect(buildError(dayAfter, [1, 3, 2]), "the variable is never declared").toBe("ERROR: CANNOT FIND SYMBOL");
  expect(buildError(sum, [0, 2, 1])).toBe("ERROR: UNREACHABLE STATEMENT");
  expect(buildError(withTax, [4, 0, 1]), "cart.sum() is not the variable sum").toBe(
    "ERROR: UNREACHABLE STATEMENT",
  );
  expect(buildError(greet, [0, 1, 4])).toBe("ERROR: MISSING RETURN STATEMENT");
});

it("fails the test of a method that compiles with a decoy in it", () => {
  for (const [puzzle, order] of [
    [sum, [0, 3, 2]],
    [sum, [0, 1, 4]],
    [greet, [0, 4, 2]],
    [dayAfter, [0, 3, 4]],
    [withTax, [0, 1, 4]],
  ] as const)
    expect(buildError(puzzle, order)).toBe("TEST FAILED: WRONG RESULT");
});
