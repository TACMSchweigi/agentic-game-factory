import { expect, test } from "@playwright/test";
import { ENEMIES } from "./domain/enemies";
import { quiet, SCENE } from "./quiet.pilot";

const GLOW = ENEMIES.factory.hatch!.glow;

test.describe.configure({ mode: "parallel" });

test("quest 31: every kind steps through both frames at its own pace and stands still in a GC pause", async ({
  page,
}) => {
  await quiet(page);
  // Per kind: the frames it showed and how often they changed, before the pause at 90 s and during it.
  const seen = await page.evaluate<
    Record<string, { frames: number[]; steps: number; paused: number }>
  >(`(async () => {
    const s = ${SCENE}, e = s.enemies, p = window.game.player, kinds = ["npe", "runtime", "checked", "factory", "ioob", "classcast"];
    const slots = kinds.map((kind, n) => e.spawn(kind, p.x + 450 * Math.cos(n), p.y + 450 * Math.sin(n)));
    const seen = kinds.map(() => ({ frames: [], steps: 0, paused: 0 }));
    const last = [];
    s.run.ms = 88_000;
    while (s.run.ms < 91_400) {
      await tick();
      const ms = s.run.ms;
      slots.forEach((i, n) => {
        const frame = frameOf(i), one = seen[n];
        if (!one.frames.includes(frame)) one.frames.push(frame);
        if (last[n] !== undefined && frame !== last[n]) { if (ms < 90_000) one.steps++; else if (ms > 90_100) one.paused++; }
        last[n] = frame;
      });
    }
    return Object.fromEntries(kinds.map((kind, n) => [kind, seen[n]])); })()`);
  for (const [kind, { frames, paused }] of Object.entries(seen)) {
    // From 6 on: a ClassCastException's flicker.
    expect(new Set(frames.filter((frame) => frame < 6)), kind).toEqual(new Set([0, 1]));
    expect(paused, kind).toBe(0);
  }
  expect(seen.runtime.steps).toBeGreaterThan(seen.npe.steps);
  expect(seen.checked.steps).toBeLessThan(seen.npe.steps);
});

test("quest 31: a ClassCastException's robot half goes dark once its dodge is spent", async ({ page }) => {
  await quiet(page);
  const { before, after } = await page.evaluate<{ before: number[]; after: number[] }>(`(async () => {
    const s = ${SCENE}, e = s.enemies, p = window.game.player, i = e.spawn("classcast", p.x + 200, p.y);
    const watch = async () => { const seen = new Set(), end = s.run.ms + 700;
      while (s.run.ms < end) { await tick(); seen.add(frameOf(i)); }
      return [...seen]; };
    const before = await watch(); e.damage(i, 5); return { before, after: await watch() }; })()`);
  // Its flicker, 6 and 7, and the teleport's glitch, 4 and 5, are quest 32's.
  expect(new Set(before.filter((frame) => frame < 6))).toEqual(new Set([0, 1]));
  expect(new Set(after.filter((frame) => frame < 4))).toEqual(new Set([2, 3]));
});

test("quest 31: a factory's mouth glows before it hatches, and only then", async ({ page }) => {
  await quiet(page);
  const { early, late, after } = await page.evaluate<
    Record<"early" | "late" | "after", number[]>
  >(`(async () => {
    const s = ${SCENE}, e = s.enemies, p = window.game.player, i = e.spawn("factory", p.x + 200, p.y);
    e.timer[i] = 1500; let hatchedAt = 0;
    const seen = { early: new Set(), late: new Set(), after: new Set() }, end = s.run.ms + 2700;
    while (s.run.ms < end) {
      await tick();
      const hatched = e.alive.reduce((n, live) => n + live, 0) > 1;
      if (hatched) hatchedAt ||= s.run.ms;
      // The open jaws of quest 32 come between.
      if (hatched && s.run.ms < hatchedAt + 300) continue;
      const part = hatched ? "after" : e.timer[i] > ${GLOW} ? "early" : "late";
      seen[part].add(frameOf(i) >> 1);
    }
    return { early: [...seen.early], late: [...seen.late], after: [...seen.after] }; })()`);
  expect({ early, late, after }).toEqual({ early: [0], late: [1], after: [0] });
});

test("quest 31: a factory that cannot hatch on a full field does not glow", async ({ page }) => {
  await quiet(page);
  const frames = await page.evaluate<number[]>(`(async () => {
    const s = ${SCENE}, e = s.enemies, p = window.game.player, i = e.spawn("factory", p.x + 200, p.y);
    e.cull = () => {};
    while (!e.crowded) { for (let n = 0; n < 50; n++) e.spawn("npe", p.x + 3000, p.y + 3000); await tick(); }
    const seen = new Set();
    for (e.timer[i] = ${GLOW}; e.timer[i] <= ${GLOW}; await tick()) seen.add(frameOf(i) >> 1);
    return [...seen]; })()`);
  expect(frames).toEqual([0]);
});
