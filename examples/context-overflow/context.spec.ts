import { expect, type Page, test } from "@playwright/test";

// Context rot: above 80k of the 100k context window, shots go astray, 15% just past 80k rising to 40% at 100k (seeded
// RNG).

test.describe.configure({ mode: "parallel" });

const SCENE = "window.game.run";
const RUN = `${SCENE}.run`;
const SKILLS = `${SCENE}.skills`;
const HOLD = 1e9;

async function open(page: Page) {
  await page.goto("/examples/context-overflow/");
  await page.waitForFunction(`${RUN} && window.game.state === "running"`);
  // Keeps Hakui alive and the tokens on the floor, so no crash and no level-up panel stops the run.
  await page.evaluate(`${RUN}.hp = ${RUN}.maxHp = 1e9; ${RUN}.collect = () => false; ${RUN}.seed(7)`);
}

/** Lets Edit swipe every frame and records, per swipe, whether it went another way than Hakui faces (right). */
async function swipe(page: Page, count: number) {
  await page.evaluate(`(() => {
    const edit = ${SKILLS}.edit, fire = edit.fire.bind(edit);
    window.astray = [];
    edit.fire = (...args) => { const fired = fire(...args); window.astray.push(edit.facing.x !== 1); return fired; };
    const again = () => { ${SKILLS}.timers.edit = 0; if (window.astray.length < ${count}) requestAnimationFrame(again); };
    again(); })()`);
  await page.waitForFunction(`window.astray.length >= ${count}`, undefined, { timeout: 30_000 });
  return page.evaluate<number>(`window.astray.slice(0, ${count}).filter(Boolean).length`);
}

test("at 85k context, 10 to 30% of 200 Edit swipes go astray (21% expected); at 80k, none", async ({
  page,
}) => {
  await open(page);
  // Bash 75k is held, so only Edit fires.
  await page.evaluate(
    `Object.assign(${RUN}.ranks, { grep: 0, edit: 1, bash: 5 }); ${SKILLS}.timers.bash = ${HOLD}`,
  );
  expect(await page.evaluate(`${RUN}.context`)).toBe(85);
  const astray = await swipe(page, 200);
  expect(astray).toBeGreaterThanOrEqual(20);
  expect(astray).toBeLessThanOrEqual(60);
  await page.evaluate(`Object.assign(${RUN}.ranks, { bash: 4, edit: 2 })`);
  expect(await page.evaluate(`${RUN}.context`)).toBe(80);
  expect(await swipe(page, 100)).toBe(0);
});

test("a hallucinating drone misses, dims and hits nothing for 3 s", async ({ page }) => {
  await open(page);
  // One drone on its 30 px orbit with the burst held, inside a ring of NPEs that stand still on that orbit.
  await page.evaluate(`Object.assign(${RUN}.ranks, { grep: 0, subagent: 1, bash: 5 });
    ${SKILLS}.timers.bash = ${HOLD}; ${SKILLS}.subagent.recharge = ${HOLD}; ${RUN}.astray = () => true;
    for (let k = 0; k < 16; k++) {
      const a = (k * Math.PI) / 8, e = ${SCENE}.enemies;
      e.pace[e.spawn("npe", window.game.player.x + 30 * Math.cos(a), window.game.player.y + 30 * Math.sin(a))] = 0;
    }`);
  await page.waitForFunction(`${SKILLS}.subagent.off[0] > 0`);
  const missAt = await page.evaluate<number>(`${RUN}.astray = () => false; ${RUN}.ms`);
  expect(await page.evaluate(`${RUN}.dealt.subagent`), "the hallucinated hit misses").toBe(0);
  expect(await page.evaluate<number>(`${SKILLS}.subagent.sprites[0].alpha`), "the drone dims").toBeLessThan(
    1,
  );
  await page.waitForFunction(`${RUN}.dealt.subagent > 0`, undefined, { timeout: 10_000 });
  expect((await page.evaluate<number>(`${RUN}.ms`)) - missAt, "it hits again only after 3 s").toBeGreaterThan(
    2800,
  );
  expect(await page.evaluate<number>(`${SKILLS}.subagent.sprites[0].alpha`)).toBe(1);
});
