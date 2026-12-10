import { expect, type Page, test } from "@playwright/test";

// Each skill's rank 5 special. A test holds the skill's rate limit (skills.timers) to place enemies first, then lets
// it fire once. Times are run time (run.ms).

test.describe.configure({ mode: "parallel" });

const SCENE = "window.game.run";
const RUN = `${SCENE}.run`;
const SKILLS = `${SCENE}.skills`;
const HOLD = 1e9;

async function open(page: Page) {
  await page.goto("/examples/context-overflow/");
  await page.waitForFunction(`${RUN} && window.game.state === "running"`);
  // Keeps Hakui alive and the tokens on the floor, so no crash and no level-up panel stops the run.
  await page.evaluate(`${RUN}.hp = ${RUN}.maxHp = 1e9; ${RUN}.collect = () => false`);
}

/** Spawns an NPE at dx, dy from Hakui; its pool index. */
const spawn = (dx: number, dy: number) =>
  `${SCENE}.enemies.spawn("npe", window.game.player.x + ${dx}, window.game.player.y + ${dy})`;

/**
 * Releases the held skill `id` and waits until it has fired once, then holds it again. It first waits for a world
 * update, which puts NPEs spawned since into `enemies.points`, where the skills look for targets.
 */
async function fireOnce(page: Page, id: string) {
  const ms = await page.evaluate<number>(`${RUN}.ms`);
  await page.waitForFunction(`${RUN}.ms > ${ms}`);
  await page.evaluate(`${SKILLS}.timers.${id} = 0`);
  await page.waitForFunction(`${SKILLS}.timers.${id} > 0 && ${SKILLS}.timers.${id} < ${HOLD}`);
  await page.evaluate(`${SKILLS}.timers.${id} = ${HOLD}`);
}

test("Grep rank 5: each beam fires again about 150 ms later", async ({ page }) => {
  await open(page);
  await page.evaluate(`${RUN}.ranks.grep = 5; ${SKILLS}.timers.grep = ${HOLD}`);
  // One NPE in front, one behind Hakui: the beam at the nearer one misses the other, so only a second shot kills it,
  // and the held rate limit keeps Grep from firing a regular shot.
  const [front, back] = await page.evaluate<[number, number]>(`(() => {
    const e = ${SCENE}.enemies, damage = e.damage.bind(e);
    window.hitAt = {};
    e.damage = (i, amount) => { window.hitAt[i] ??= ${RUN}.ms; return damage(i, amount); };
    return [${spawn(40, 0)}, ${spawn(-60, 0)}]; })()`);
  await fireOnce(page, "grep");
  await page.waitForFunction(`window.hitAt[${front}] !== undefined && window.hitAt[${back}] !== undefined`);
  const hitAt = await page.evaluate<Record<number, number>>("window.hitAt");
  const gap = hitAt[back] - hitAt[front];
  expect(gap).toBeGreaterThanOrEqual(100);
  expect(gap).toBeLessThan(400);
});

test("Edit rank 5: every 3rd swipe also hits an NPE behind Hakui", async ({ page }) => {
  await open(page);
  // Hakui faces right; an NPE 38 px to its left is outside the 250-degree arc and past the 34 px blade, inside the
  // all-ways swipe's 42 px. It stands still (pace 0), or it would walk inside the plain blade's reach before the swipe.
  await page.evaluate(`${RUN}.ranks.grep = 0; ${RUN}.ranks.edit = 5; ${SKILLS}.timers.edit = ${HOLD};
    ${SKILLS}.edit.swipes = 0`);
  const still = `(() => { const i = ${spawn(-38, 0)}; ${SCENE}.enemies.pace[i] = 0; return i; })()`;
  const missed = await page.evaluate<number>(still);
  await fireOnce(page, "edit");
  expect(await page.evaluate(`${SCENE}.enemies.alive[${missed}]`), "the 1st swipe misses it").toBe(1);
  await page.evaluate(`${SCENE}.enemies.damage(${missed}, 1e9); ${SKILLS}.edit.swipes = 2`);
  const behind = await page.evaluate<number>(still);
  await fireOnce(page, "edit");
  expect(await page.evaluate(`${SCENE}.enemies.alive[${behind}]`), "the 3rd swipe hits it").toBe(0);
});

test("Bash rank 5: every 3rd blast leaves a field that burns an NPE walking in", async ({ page }) => {
  await open(page);
  await page.evaluate(`${RUN}.ranks.grep = 0; ${RUN}.ranks.bash = 5; ${SKILLS}.timers.bash = ${HOLD};
    ${SKILLS}.bash.blasts = 0`);
  const fields = () => page.evaluate<number>(`${SKILLS}.bash.fields.filter((f) => f.visible).length`);
  const cluster = `for (let k = 0; k < 3; k++) ${spawn(80, 0)}`;
  await page.evaluate(cluster);
  await fireOnce(page, "bash");
  expect(await fields(), "the 1st blast leaves no field").toBe(0);
  await page.evaluate(`${cluster}; ${SKILLS}.bash.blasts = 2`);
  await fireOnce(page, "bash");
  expect(await fields(), "the 3rd blast leaves a field").toBe(1);
  // The field (66 px around x + 80) ends at x + 146: this NPE starts outside it and walks through it to Hakui while
  // Bash itself stays held.
  const dealt = await page.evaluate<number>(`${RUN}.dealt.bash`);
  const walker = await page.evaluate<number>(spawn(160, 0));
  await page.waitForFunction(`!${SCENE}.enemies.alive[${walker}]`, undefined, { timeout: 5000 });
  expect(await page.evaluate<number>(`${RUN}.dealt.bash`)).toBeGreaterThan(dealt);
});

test("Subagent rank 5: every 2nd burst spins faster and its drones reach about twice as far", async ({
  page,
}) => {
  await open(page);
  await page.evaluate(`${RUN}.ranks.grep = 0; ${RUN}.ranks.subagent = 5; ${SKILLS}.subagent.bursts = 0`);
  const reach = () =>
    page.evaluate<number>(`Math.max(...${SKILLS}.subagent.sprites.map((s) =>
      Math.hypot(s.x - window.game.player.x, s.y - window.game.player.y)))`);
  // The burst holds at its peak from 600 to 2100 ms in.
  const atPeak = `${SKILLS}.subagent.burst > 900 && ${SKILLS}.subagent.burst < 1800`;
  await page.waitForFunction(atPeak);
  expect(await reach(), "a 1st burst widens the 30 px orbit to 38 px").toBeLessThan(45);
  // Ends this burst and skips the rate limit: the next frame starts the 2nd.
  await page.evaluate(`${SKILLS}.subagent.burst = -1; ${SKILLS}.subagent.recharge = 0`);
  await page.waitForFunction(atPeak);
  expect(await reach(), "the 2nd burst spirals out to 60 px").toBeGreaterThan(55);
  expect(await page.evaluate(`${SKILLS}.subagent.peak`)).toBe(4);
});
