import { describe, expect, it } from "vitest";
import { GC, GC_PAUSES, gcPause } from "./gc";

describe("GC pause", () => {
  it("pauses for GC.ms every 90 s of run time, never before the first", () => {
    expect(gcPause(0)).toBeUndefined();
    expect(gcPause(89_999)).toBeUndefined();
    expect(gcPause(90_000)).toBe(GC_PAUSES[0]);
    expect(gcPause(90_000 + GC.ms - 1)).toBe(GC_PAUSES[0]);
    expect(gcPause(90_000 + GC.ms)).toBeUndefined();
    expect(gcPause(180_010)).toBe(GC_PAUSES[1]);
  });

  it("comes more often past five minutes, 60 s apart from fifteen minutes on", () => {
    const gaps = GC_PAUSES.slice(1).map((pause, n) => pause.at - GC_PAUSES[n].at);
    const after = (seconds: number) => GC_PAUSES.findIndex((pause) => pause.at >= seconds * 1000);
    expect(gaps[0]).toBe(90_000);
    expect(gaps[after(600)]).toBeLessThan(90_000);
    expect(gaps[after(900)]).toBe(60_000);
  });

  it("makes every third pause from ten minutes on a longer full GC, none before", () => {
    const late = GC_PAUSES.filter((pause) => pause.at >= 600_000);
    expect(GC_PAUSES.filter((pause) => pause.at < 600_000).some((pause) => pause.full)).toBe(false);
    expect(late.slice(0, 6).map((pause) => pause.full)).toEqual([false, false, true, false, false, true]);
    expect(late[2].ms).toBeGreaterThan(GC.ms);
    expect(gcPause(late[2].at + GC.ms + 1)).toBe(late[2]);
  });
});
