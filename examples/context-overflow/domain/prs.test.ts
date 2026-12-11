import { describe, expect, it } from "vitest";
import { earnedPrs, freshSave, parseSave } from "./prs";

describe("merged PRs", () => {
  it("pays 1 per full minute and 1 per 500 kills", () => {
    expect(earnedPrs(59.9, 499, false)).toBe(0);
    expect(earnedPrs(60, 500, false)).toBe(2);
    expect(earnedPrs(300, 1100, false)).toBe(7);
  });

  it("pays 10 more for a run System.exit ended", () => {
    expect(earnedPrs(1801, 15_000, true)).toBe(30 + 30 + 10);
  });
});

describe("save", () => {
  it("reads a saved total", () => {
    expect(parseSave('{"prs":42}').prs).toBe(42);
  });

  it("starts fresh when nothing is saved or the save is corrupt", () => {
    for (const text of [
      null,
      "",
      "{not json",
      "null",
      "[]",
      '"42"',
      '{"prs":-1}',
      '{"prs":1.5}',
      '{"prs":"9"}',
    ])
      expect(parseSave(text)).toEqual(freshSave());
  });
});
