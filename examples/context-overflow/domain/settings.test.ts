import { describe, expect, it } from "vitest";
import { change, DEFAULTS, parseSettings } from "./settings";

describe("settings", () => {
  it("reads back what was saved", () => {
    const settings = { ...DEFAULTS, sound: 0, music: 3, shake: false };
    expect(parseSettings(JSON.stringify(settings))).toEqual(settings);
  });

  it("falls back to the default for each value that is missing or out of range", () => {
    for (const text of [
      null,
      "",
      "{not json",
      "null",
      "[]",
      '{"music":11,"sound":-1}',
      '{"music":2.5,"shake":"no"}',
    ])
      expect(parseSettings(text)).toEqual(DEFAULTS);
    expect(parseSettings('{"music":4,"shake":"no"}')).toEqual({ ...DEFAULTS, music: 4 });
  });

  it("steps a volume within 0 to 10", () => {
    expect(change({ ...DEFAULTS, music: 5 }, "music", -1).music).toBe(4);
    expect(change({ ...DEFAULTS, music: 10 }, "music", 1).music).toBe(10);
    expect(change({ ...DEFAULTS, music: 0 }, "music", -1).music).toBe(0);
  });

  it("switches a toggle off to the left and on to the right", () => {
    expect(change(DEFAULTS, "shake", -1).shake).toBe(false);
    expect(change(DEFAULTS, "shake", 1).shake).toBe(true);
  });
});
