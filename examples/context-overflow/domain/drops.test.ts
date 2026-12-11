import { describe, expect, it } from "vitest";
import { DROP_CHANCE, DROP_COOLDOWN_MS, hotfixHeal, neverDropped, rollDrop, rollRelease } from "./drops";

describe("drops", () => {
  it("rolls each drop within its own chance and nothing above them all", () => {
    const roll = (value: number) => rollDrop(() => value, 0, neverDropped());
    expect(roll(0)).toBe("hotfix");
    expect(roll(DROP_CHANCE.hotfix + 0.0001)).toBe("pull");
    expect(roll(DROP_CHANCE.hotfix + DROP_CHANCE.pull + DROP_CHANCE.kill - 0.0001)).toBe("kill");
    expect(roll(DROP_CHANCE.hotfix + DROP_CHANCE.pull + DROP_CHANCE.kill + 0.0001)).toBeUndefined();
  });

  it("drops each kind at most once per its cooldown, however many kills", () => {
    const last = neverDropped();
    const counts = { hotfix: 0, pull: 0, kill: 0, release: 0 };
    // 10,000 kills in one minute, every one a lucky roll for one of the three kinds.
    for (let n = 0; n < 10_000; n++) {
      const lucky = [0, DROP_CHANCE.hotfix, DROP_CHANCE.hotfix + DROP_CHANCE.pull][n % 3];
      const kind = rollDrop(() => lucky, n * 6, last);
      if (kind) counts[kind]++;
    }
    expect(counts.hotfix).toBe(Math.ceil(60_000 / DROP_COOLDOWN_MS.hotfix));
    expect(counts.pull).toBe(Math.ceil(60_000 / DROP_COOLDOWN_MS.pull));
    expect(counts.kill).toBe(Math.ceil(60_000 / DROP_COOLDOWN_MS.kill));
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
