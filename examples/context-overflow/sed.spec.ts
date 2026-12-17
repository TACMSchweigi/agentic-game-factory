import { expect, type Page, test } from "@playwright/test";

// SED: Grep 5 and Edit 5 merge into it on /compact; its swipes fly at the nearest enemy and pierce. A test holds its
// rate limit (skills.timers) to place enemies first, then lets it fire once and reads each hit's run time.

test.describe.configure({ mode: "parallel" });

const SCENE = "window.game.run";
const RUN = `${SCENE}.run`;
const SKILLS = `${SCENE}.skills`;
const HOLD = 1e9;

async function start(page: Page) {
  await page.goto("/examples/context-overflow/");
  await page.waitForFunction(`${RUN} && window.game.state === "running"`);
  await page.evaluate(`${RUN}.hp = ${RUN}.maxHp = 1e9; ${RUN}.collect = () => false`);
}

/** Starts a run with only SED, at `rank` and held; `window.hits` lists the run time of each enemy's hits. */
async function open(page: Page, rank = 1) {
  await start(page);
  await page.evaluate(`(() => { const r = ${RUN}, e = ${SCENE}.enemies, damage = e.damage.bind(e);
    r.ranks.grep = 0; r.ranks.sed = ${rank}; ${SKILLS}.timers.sed = ${HOLD};
    window.hits = {};
    e.damage = (i, ...rest) => { (window.hits[i] ??= []).push(r.ms); return damage(i, ...rest); }; })()`);
}

/** Spawns CheckedExceptions that stand still at each dx, dy from Hakui and survive every hit; their pool indices. */
const place = (page: Page, ...at: [number, number][]) =>
  page.evaluate<number[]>(`${JSON.stringify(at)}.map(([dx, dy]) => { const e = ${SCENE}.enemies;
    const i = e.spawn("checked", window.game.player.x + dx, window.game.player.y + dy);
    e.pace[i] = 0; e.hp[i] = 1e6; return i; })`);

/** Fires SED once, after a world update has put the new enemies into `enemies.points`, and lets its swipes land. */
async function fireOnce(page: Page) {
  const ms = await page.evaluate<number>(`${RUN}.ms`);
  await page.waitForFunction(`${RUN}.ms > ${ms}`);
  await page.evaluate(`window.hits = {}; ${SKILLS}.timers.sed = 0`);
  await page.waitForFunction(`${SKILLS}.timers.sed > 0 && ${SKILLS}.timers.sed < ${HOLD}`);
  const fired = await page.evaluate<number>(`${SKILLS}.timers.sed = ${HOLD}; ${RUN}.ms`);
  await page.waitForFunction(`${RUN}.ms > ${fired + 1200}`);
  return page.evaluate<Record<number, number[]>>("window.hits");
}

test("Grep 5 and Edit 5 merge into SED on /compact, which frees context for the pick", async ({ page }) => {
  await start(page);
  await page.evaluate(`(() => { const r = ${RUN}; Object.assign(r.ranks, { grep: 5, edit: 5 });
    r.offer = () => { r.choices.length = 0; r.choices.push("bash", "uptime", "tier"); return r.choices; };
    r.pending = 1; ${SCENE}.picks.offer(); })()`);
  await page.waitForFunction(`window.game.state === "levelup"`);
  expect(await page.evaluate(`${RUN}.context`)).toBe(90);

  await page.keyboard.press("Digit1");
  await page.waitForFunction(`window.game.state === "compact"`);
  const shown = (text: string) =>
    page.evaluate<number>(`${SCENE}.children.list.filter((o) => o.visible && o.text === "${text}").length`);
  expect(await shown("MERGE GREP + EDIT")).toBe(1);
  await page.keyboard.press("Digit1");
  await expect.poll(() => shown("SUMMARY")).toBe(1);
  await page.keyboard.press("Digit1");
  await page.waitForFunction(`window.game.state === "running"`);
  expect(await page.evaluate(`${RUN}.ranks`)).toEqual({ grep: 0, edit: 0, sed: 1, bash: 1, subagent: 0 });
  expect(await page.evaluate(`${RUN}.context`)).toBe(20 + 15);

  const icons = `${SCENE}.children.list.filter((o) => o.visible && /^icon-/.test(o.texture?.key)).map((o) => o.texture.key)`;
  await expect.poll(() => page.evaluate(icons)).toEqual(["icon-sed", "icon-bash"]);
  await page.evaluate(`${SCENE}.enemies.spawn("npe", window.game.player.x + 60, window.game.player.y)`);
  await page.waitForFunction(`${RUN}.dealt.sed > 0`);
});

test("a swipe flies: it hits a near enemy before a far one, each once, and one 30 px beside its path", async ({
  page,
}) => {
  await open(page);
  const [near, beside, far, behind] = await place(page, [50, 0], [130, 30], [240, 0], [-60, 0]);
  const hits = await fireOnce(page);
  expect([near, beside, far].map((i) => hits[i]?.length)).toEqual([1, 1, 1]);
  expect(hits[behind], "nothing behind Hakui").toBeUndefined();
  expect(hits[far][0] - hits[near][0]).toBeGreaterThan(250);
});

test("a swipe throws what it hits away from Hakui", async ({ page }) => {
  await open(page);
  const [near] = await place(page, [50, 0]);
  await fireOnce(page);
  const dx = await page.evaluate<number>(`${SCENE}.enemies.sprites[${near}].x - window.game.player.x`);
  expect(dx).toBeGreaterThan(70);
});

test("a rank 1 swipe stops after 6 enemies", async ({ page }) => {
  await open(page);
  const at = Array.from({ length: 8 }, (_, k): [number, number] => [40 + k * 25, 0]);
  const enemies = await place(page, ...at);
  const hits = await fireOnce(page);
  expect(enemies.filter((i) => hits[i])).toEqual(enemies.slice(0, 6));
});

test("rank 5: every swipe flies again about 150 ms later", async ({ page }) => {
  await open(page, 5);
  const [lone] = await place(page, [50, 0]);
  const [first, second, ...more] = (await fireOnce(page))[lone];
  expect(more).toEqual([]);
  expect(second - first).toBeGreaterThanOrEqual(100);
  expect(second - first).toBeLessThan(400);
});

test("+1 PROJECTILE: a second swipe flies at the nearest enemy off the first one's path", async ({
  page,
}) => {
  await open(page);
  await page.evaluate(`${RUN}.summaries.projectile = 1`);
  const [front, inPath, off] = await place(page, [50, 0], [90, 0], [0, -120]);
  const hits = await fireOnce(page);
  expect([front, inPath, off].map((i) => hits[i]?.length)).toEqual([1, 1, 1]);
});

test("context rot sends a swipe astray", async ({ page }) => {
  await open(page);
  // A roll of 0.5 points the stray swipe left, away from the nearest enemy.
  await page.evaluate(`${RUN}.astray = () => true; ${RUN}.random = () => 0.5`);
  const [front, left] = await place(page, [50, 0], [-120, 0]);
  const hits = await fireOnce(page);
  expect([hits[front]?.length, hits[left]?.length]).toEqual([undefined, 1]);
});
