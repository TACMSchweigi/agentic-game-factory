import { describe, expect, it } from "vitest";
import { DROP_CHANCE, hotfixHeal, rollDrop, rollRelease } from "./drops";

describe("drops", () => {
  it("rolls each drop within its own chance and nothing above them all", () => {
    expect(rollDrop(() => 0)).toBe("hotfix");
    expect(rollDrop(() => DROP_CHANCE.hotfix + 0.0001)).toBe("pull");
    expect(rollDrop(() => DROP_CHANCE.hotfix + DROP_CHANCE.pull + DROP_CHANCE.kill - 0.0001)).toBe("kill");
    expect(rollDrop(() => DROP_CHANCE.hotfix + DROP_CHANCE.pull + DROP_CHANCE.kill + 0.0001)).toBeUndefined();
  });

  it("heals 20 to 40% of max HP", () => {
    expect(hotfixHeal(100, () => 0)).toBe(20);
    expect(hotfixHeal(100, () => 0.999)).toBe(40);
  });

  it("opens a chest as PATCH, MINOR or MAJOR for 1, 2 or 3 upgrades", () => {
    expect(rollRelease(() => 0.1)).toMatchObject({ name: "PATCH", upgrades: 1 });
    expect(rollRelease(() => 0.8)).toMatchObject({ name: "MINOR", upgrades: 2 });
    expect(rollRelease(() => 0.99)).toMatchObject({ name: "MAJOR", upgrades: 3 });
  });
});
