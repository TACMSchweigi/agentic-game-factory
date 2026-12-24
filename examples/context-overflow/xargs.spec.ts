import { expect, test } from "@playwright/test";
import { fireOnce, merge, openWith, place, RUN, SCENE } from "./merges.pilot";

// XARGS: Grep 5 and Bash 5 merge into it on /compact; its beam sets off a small blast on every enemy it hits.

test.describe.configure({ mode: "parallel" });

test("Grep 5 and Bash 5 merge into XARGS on /compact, which frees context for the pick", async ({ page }) => {
  await merge(page, ["grep", "bash"], "xargs", "edit");
});

test("the beam's hits blast what stands beside them, and each enemy is hit once a shot", async ({ page }) => {
  await openWith(page, "xargs");
  // The blasts at 60 and 75 overlap, on each other and on the enemy 22 px beside the beam.
  const [near, next, beside, off] = await place(page, [
    [60, 0],
    [75, 0],
    [67, 22],
    [67, 60],
  ]);
  const hits = await fireOnce(page, "xargs");
  expect([near, next, beside].map((i) => hits[i]?.length)).toEqual([1, 1, 1]);
  expect(hits[off], "outside every blast").toBeUndefined();
});

test("a rank 1 beam stops after 3 enemies", async ({ page }) => {
  await openWith(page, "xargs");
  const at = Array.from({ length: 5 }, (_, k): [number, number] => [40 + k * 40, 0]);
  const enemies = await place(page, at);
  const hits = await fireOnce(page, "xargs");
  expect(enemies.filter((i) => hits[i])).toEqual(enemies.slice(0, 3));
});

// Four enemies in a line away from the beam, each 20 px from the last: the beam hits the first, whose blast hits the
// second. Only a chain reaches the third, and none the fourth.
const LINE: [number, number][] = [
  [60, 0],
  [60, 20],
  [60, 40],
  [60, 60],
];

for (const { rank, hp, reached, name } of [
  { rank: 5, hp: 10, reached: 3, name: "rank 5: a blast's kill sets off one more blast, and no further one" },
  { rank: 5, hp: 1e6, reached: 2, name: "rank 5: an enemy that survives a blast sets off none" },
  { rank: 4, hp: 10, reached: 2, name: "rank 4: no chain" },
])
  test(name, async ({ page }) => {
    await openWith(page, "xargs", rank);
    const enemies = await place(page, LINE, hp);
    const hits = await fireOnce(page, "xargs");
    expect(enemies.map((i) => hits[i]?.length ?? 0)).toEqual(LINE.map((_, k) => (k < reached ? 1 : 0)));
  });

test("+1 PROJECTILE: a second beam goes to the nearest enemy the first shot spared", async ({ page }) => {
  await openWith(page, "xargs");
  await page.evaluate(`${RUN}.summaries.projectile = 1`);
  const [front, blasted, off] = await place(page, [
    [50, 0],
    [50, 20],
    [0, -120],
  ]);
  const hits = await fireOnce(page, "xargs");
  expect([front, blasted, off].map((i) => hits[i]?.length)).toEqual([1, 1, 1]);
});

test("context rot sends the beam astray", async ({ page }) => {
  await openWith(page, "xargs");
  // A roll of 0.5 points the stray beam left, away from the nearest enemy.
  await page.evaluate(`${RUN}.astray = () => true; ${RUN}.random = () => 0.5`);
  const [front, left] = await place(page, [
    [50, 0],
    [-120, 0],
  ]);
  const hits = await fireOnce(page, "xargs");
  expect([hits[front]?.length, hits[left]?.length]).toEqual([undefined, 1]);
});

test("a burning field goes out with the Bash that a merge takes away", async ({ page }) => {
  await openWith(page, "xargs");
  await page.evaluate(`${SCENE}.skills.bash.ignite(window.game.player.x + 60, window.game.player.y, 66)`);
  const [inside] = await place(page, [[60, 0]]);
  const ms = await page.evaluate<number>(`${RUN}.ms`);
  await page.waitForFunction(`${RUN}.ms > ${ms + 700}`);
  expect(await page.evaluate(`${SCENE}.enemies.hp[${inside}]`)).toBe(1e6);
  expect(await page.evaluate(`${SCENE}.skills.bash.fields.some((f) => f.visible)`)).toBe(false);
});
