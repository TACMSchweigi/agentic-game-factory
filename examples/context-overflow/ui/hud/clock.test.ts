import { describe, expect, it } from "vitest";
import { clock } from "./parts";

describe("clock", () => {
  it("shows minutes and seconds, each two digits", () => {
    expect(clock(0)).toBe("00:00");
    expect(clock(59.9)).toBe("00:59");
    expect(clock(61)).toBe("01:01");
    expect(clock(3600)).toBe("60:00");
  });
});
