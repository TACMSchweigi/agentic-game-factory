import { expect, test } from "@playwright/test";
import { fireOnce, merge, openWith, place, RUN, SCENE } from "./merges.pilot";

// SED: Grep 5 and Edit 5 merge into it on /compact; its swipes fly at the nearest enemy and pierce.

test.describe.configure({ mode: "parallel" });

test("Grep 5 and Edit 5 merge into SED on /compact, which frees context for the pick", async ({ page }) => {
  await merge(page, ["grep", "edit"], "sed", "bash");
});

test("a swipe flies: it hits a near enemy before a far one, each once, and one 30 px beside its path", async ({
  page,
}) => {
  await openWith(page, "sed");
  const [near, beside, far, behind] = await place(page, [
    [50, 0],
    [130, 30],
    [240, 0],
    [-60, 0],
  ]);
  const hits = await fireOnce(page, "sed");
  expect([near, beside, far].map((i) => hits[i]?.length)).toEqual([1, 1, 1]);
  expect(hits[behind], "nothing behind Hakui").toBeUndefined();
  expect(hits[far][0] - hits[near][0]).toBeGreaterThan(250);
});

test("a swipe throws what it hits away from Hakui", async ({ page }) => {
  await openWith(page, "sed");
  const [near] = await place(page, [[50, 0]]);
  await fireOnce(page, "sed");
  const dx = await page.evaluate<number>(`${SCENE}.enemies.sprites[${near}].x - window.game.player.x`);
  expect(dx).toBeGreaterThan(70);
});

test("a rank 1 swipe stops after 6 enemies", async ({ page }) => {
  await openWith(page, "sed");
  const at = Array.from({ length: 8 }, (_, k): [number, number] => [40 + k * 25, 0]);
  const enemies = await place(page, at);
  const hits = await fireOnce(page, "sed");
  expect(enemies.filter((i) => hits[i])).toEqual(enemies.slice(0, 6));
});

test("rank 5: every swipe flies again about 150 ms later", async ({ page }) => {
  await openWith(page, "sed", 5);
  const [lone] = await place(page, [[50, 0]]);
  const [first, second, ...more] = (await fireOnce(page, "sed"))[lone];
  expect(more).toEqual([]);
  expect(second - first).toBeGreaterThanOrEqual(100);
  expect(second - first).toBeLessThan(400);
});

test("+1 PROJECTILE: a second swipe flies at the nearest enemy off the first one's path", async ({
  page,
}) => {
  await openWith(page, "sed");
  await page.evaluate(`${RUN}.summaries.projectile = 1`);
  const [front, inPath, off] = await place(page, [
    [50, 0],
    [90, 0],
    [0, -120],
  ]);
  const hits = await fireOnce(page, "sed");
  expect([front, inPath, off].map((i) => hits[i]?.length)).toEqual([1, 1, 1]);
});

test("context rot sends a swipe astray", async ({ page }) => {
  await openWith(page, "sed");
  // A roll of 0.5 points the stray swipe left, away from the nearest enemy.
  await page.evaluate(`${RUN}.astray = () => true; ${RUN}.random = () => 0.5`);
  const [front, left] = await place(page, [
    [50, 0],
    [-120, 0],
  ]);
  const hits = await fireOnce(page, "sed");
  expect([hits[front]?.length, hits[left]?.length]).toEqual([undefined, 1]);
});
