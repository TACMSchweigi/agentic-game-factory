import { describe, expect, it } from "vitest";
import { GC, gcPaused } from "./gc";

describe("GC pause", () => {
  it("pauses for GC.ms every GC.every ms of run time, never before the first", () => {
    expect(gcPaused(0)).toBe(false);
    expect(gcPaused(GC.every - 1)).toBe(false);
    expect(gcPaused(GC.every)).toBe(true);
    expect(gcPaused(GC.every + GC.ms - 1)).toBe(true);
    expect(gcPaused(GC.every + GC.ms)).toBe(false);
    expect(gcPaused(2 * GC.every + 10)).toBe(true);
  });
});
