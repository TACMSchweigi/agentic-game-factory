import { expect, type Page, test } from "@playwright/test";

// Times are run time (run.ms); a test jumps the run clock to the minute it is about.

test.describe.configure({ mode: "parallel" });

const SCENE = "window.game.run";
const RUN = `${SCENE}.run`;

async function open(page: Page) {
  await page.goto("/examples/context-overflow/");
  await page.waitForFunction(`${RUN} && window.game.state === "running"`);
}

/** Jumps the run clock to `ms` and waits for a frame to run there. */
async function jump(page: Page, ms: number) {
  await page.evaluate(`${RUN}.ms = ${ms}`);
  await page.waitForFunction(`${RUN}.ms > ${ms}`);
}

test("quest 21: an enemy spawned at 15:00 has more HP and walks faster than one at 5:00", async ({
  page,
}) => {
  await open(page);
  await page.evaluate(`${RUN}.hp = ${RUN}.maxHp = 1e9`);
  const spawned = `(() => { const e = ${SCENE}.enemies, p = window.game.player;
    const i = e.spawn("npe", p.x + 300, p.y); return [e.maxHp[i], e.speedScale]; })()`;
  await jump(page, 300_000);
  const [hp5, speed5] = await page.evaluate<number[]>(spawned);
  await jump(page, 900_000);
  const [hp15, speed15] = await page.evaluate<number[]>(spawned);
  expect(hp15).toBeGreaterThan(hp5);
  expect(speed15).toBeGreaterThan(speed5);
});

test("quest 21: a StackOverflowError with scaled HP splits and dies", async ({ page }) => {
  await open(page);
  // 1.0208333 is the HP scale at 5:25: 160 times it is no whole number, and its 75% split once rounded wrongly.
  const left = await page.evaluate<number>(`(() => { const e = ${SCENE}.enemies, p = window.game.player;
    e.hpScale = 1.0208333; e.spawn("soe", p.x + 200, p.y);
    for (let round = 0; round < 500 && e.elites > 0; round++)
      for (let i = 0; i < e.alive.length; i++) if (e.alive[i] && e.kinds[i] === "soe") e.damage(i, 7);
    return e.elites; })()`);
  expect(left).toBe(0);
});

test("quest 21: an idle Hakui at 15:00 crashes within 10 s", async ({ page }) => {
  test.setTimeout(90_000);
  await open(page);
  await page.evaluate(`(() => { ${RUN}.collect = () => false; ${SCENE}.drops.roll = () => {}; })()`);
  await jump(page, 900_000);
  await page.waitForFunction(`window.game.state === "crashed" || ${RUN}.ms > 910_000`, undefined, {
    timeout: 80_000,
  });
  expect(await page.evaluate<string>("window.game.state")).toBe("crashed");
});
