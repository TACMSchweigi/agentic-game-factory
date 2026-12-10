import { expect, type Page, test } from "@playwright/test";

test.describe.configure({ mode: "parallel" });

const SCENE = "window.game.run";
const RUN = `${SCENE}.run`;

/**
 * A quiet run: Hakui cannot die, no skill fires and the director sends no one, so only the enemies a test places act.
 * `window.spawned` counts every NullPointerException spawned from then on.
 */
async function quiet(page: Page) {
  await page.goto("/examples/context-overflow/");
  await page.waitForFunction(`${RUN} && window.game.state === "running"`);
  await page.evaluate(`(() => { const s = ${SCENE}, r = s.run; r.hp = r.maxHp = 1e9; r.ranks.grep = 0;
    s.spawnDue = () => {}; const e = s.enemies; for (let i = 0; i < e.alive.length; i++) e.alive[i] = 0;
    const spawn = e.spawn.bind(e); window.spawned = 0;
    e.spawn = (kind, x, y) => { if (kind === "npe") window.spawned++; return spawn(kind, x, y); }; })()`);
}

test("quest 10: an AbstractFactoryFactory spawns NullPointerExceptions", async ({ page }) => {
  await quiet(page);
  await page.evaluate(`${SCENE}.enemies.spawn("factory", window.game.player.x + 200, window.game.player.y)`);
  await page.waitForFunction(`window.spawned > 0 || ${RUN}.seconds > 8`);
  expect(await page.evaluate<number>("window.spawned")).toBeGreaterThan(0);
});

test("quest 10: a CheckedException's hit pushes Hakui back and stuns it", async ({ page }) => {
  await quiet(page);
  const x = await page.evaluate<number>("window.game.player.x");
  await page.keyboard.down("KeyD");
  await page.evaluate(`${SCENE}.enemies.spawn("checked", window.game.player.x + 12, window.game.player.y)`);
  await page.waitForFunction(`${RUN}.stunned`);
  await page.waitForTimeout(250);
  const pushed = await page.evaluate<number>("window.game.player.x");
  expect(pushed).toBeLessThan(x);
  expect(await page.evaluate<boolean>(`${RUN}.stunned`)).toBe(true);
  await page.waitForTimeout(150);
  expect(await page.evaluate<number>("window.game.player.x")).toBeLessThanOrEqual(pushed + 1);
  await page.keyboard.up("KeyD");
});

test("quest 10: a CheckedException stuns even with an NPE in an earlier pool slot touching Hakui", async ({
  page,
}) => {
  await quiet(page);
  const slots = await page.evaluate<
    number[]
  >(`(() => { const e = ${SCENE}.enemies, { x, y } = window.game.player;
    return [e.spawn("npe", x + 2, y), e.spawn("checked", x - 2, y)]; })()`);
  expect(slots[0]).toBeLessThan(slots[1]);
  await page.waitForFunction(`${RUN}.stunned || ${RUN}.seconds > 2`);
  expect(await page.evaluate<boolean>(`${RUN}.stunned`)).toBe(true);
});

test("quest 10: a factory leaves the last 100 pool slots to the director", async ({ page }) => {
  await quiet(page);
  await page.evaluate(`(() => { const e = ${SCENE}.enemies, { x, y } = window.game.player;
    e.spawn("factory", x + 200, y);
    for (let i = 0; i < 299; i++) e.spawn("npe", x + 3000, y + 3000); window.spawned = 0;
    ${SCENE}.enemies.cull = () => {}; })()`);
  await page.waitForFunction(`${RUN}.seconds > 5`);
  expect(await page.evaluate<number>("window.spawned")).toBe(0);
});
