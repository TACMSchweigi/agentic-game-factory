import { expect, type Page, test } from "@playwright/test";

test.describe.configure({ mode: "parallel" });

const SCENE = "window.game.run";
const RUN = `${SCENE}.run`;
const ENEMIES = `${SCENE}.enemies`;

/** A run where Hakui cannot die or level up, no skill fires and no one comes but what the test places. */
async function quiet(page: Page) {
  await page.goto("/examples/context-overflow/");
  await page.waitForFunction(`${RUN} && window.game.state === "running"`);
  await page.evaluate(`(() => { const s = ${SCENE}, r = s.run; r.hp = r.maxHp = 1e9; r.ranks.grep = 0;
    r.collect = () => false; s.spawner.update = () => {}; s.enemies.alive.fill(0);
    s.enemies.sprites.forEach((e) => e.setVisible(false)); })()`);
}

/** Spawns `kind` at dx, dy from Hakui; its pool slot. */
const spawn = (page: Page, kind: string, dx: number, dy = 0) =>
  page.evaluate<number>(
    `${ENEMIES}.spawn("${kind}", window.game.player.x + ${dx}, window.game.player.y + ${dy})`,
  );

const CHESTS = `${SCENE}.drops.sprites.filter((s, i) => ${SCENE}.drops.alive[i] && ${SCENE}.drops.kinds[i] === "release")`;

for (const kind of ["soe", "oom"])
  test(`quest 18: KILL -9 on an elite ${kind} leaves one RELEASE chest where it died`, async ({ page }) => {
    await quiet(page);
    const i = await spawn(page, kind, 200);
    const [died, chests] = await page.evaluate<[number, number[]]>(`(() => {
      const x = ${ENEMIES}.sprites[${i}].x, p = window.game.player;
      ${ENEMIES}.killInView(p.x, p.y, 480, 270);
      return [x, ${CHESTS}.map((s) => s.x)]; })()`);
    expect(chests).toEqual([died]);
  });

test("quest 18: 1000 normal kills leave no RELEASE chest", async ({ page }) => {
  await quiet(page);
  const [kills, chests] = await page.evaluate<[number, number]>(`(() => {
    const e = ${ENEMIES}, d = ${SCENE}.drops, p = window.game.player, drop = d.drop.bind(d);
    const kinds = ["npe", "runtime", "checked", "factory", "ioob"];
    let chests = 0;
    d.drop = (kind, x, y) => { if (kind === "release") chests++; return drop(kind, x, y); };
    for (let n = 0; n < 1000; n++) e.damage(e.spawn(kinds[n % 5], p.x + 300, p.y), 1e6);
    return [${RUN}.kills, chests]; })()`);
  expect([kills, chests]).toEqual([1000, 0]);
});

test("quest 18: an elite takes no knockback, a normal enemy does", async ({ page }) => {
  await quiet(page);
  const elite = await spawn(page, "oom", 200);
  const npe = await spawn(page, "npe", 200, 60);
  const x = (i: number) => page.evaluate<number>(`${ENEMIES}.sprites[${i}].x`);
  const start = await x(elite);
  await page.evaluate(`(() => { const e = ${ENEMIES}, { x, y } = window.game.player;
    e.knock(${elite}, x, y, 220); e.knock(${npe}, x, y, 220); })()`);
  await page.waitForTimeout(150);
  expect(await x(elite)).toBeLessThanOrEqual(start);
  expect(await x(npe)).toBeGreaterThan(start + 5);
});

test("quest 18: an outrun elite comes back ahead of Hakui with the HP it had, an outrun NPE is gone", async ({
  page,
}) => {
  await quiet(page);
  await page.keyboard.down("KeyD");
  await page.waitForTimeout(100);
  const elite = await spawn(page, "oom", -1200);
  const npe = await spawn(page, "npe", -1200, 60);
  await page.evaluate(`${ENEMIES}.hp[${elite}] = 321`);
  await page.waitForFunction(`!${ENEMIES}.alive[${npe}]`);
  await page.keyboard.up("KeyD");
  const [alive, hp, dx] = await page.evaluate<number[]>(
    `[${ENEMIES}.alive[${elite}], ${ENEMIES}.hp[${elite}], ${ENEMIES}.sprites[${elite}].x - window.game.player.x]`,
  );
  expect([alive, hp]).toEqual([1, 321]);
  expect(dx).toBeGreaterThan(440);
  expect(dx).toBeLessThan(900);
});

test("quest 18: the next elite waits while one is alive", async ({ page }) => {
  await quiet(page);
  await page.evaluate(`delete ${SCENE}.spawner.update; ${SCENE}.spawner.elite.left = 0`);
  await page.waitForFunction(`${ENEMIES}.elites === 1`);
  await page.evaluate(`${SCENE}.spawner.elite.left = 0`);
  await page.waitForTimeout(300);
  expect(await page.evaluate<number>(`${ENEMIES}.elites`)).toBe(1);
  expect(await page.evaluate<number>(`${SCENE}.spawner.elite.left`)).toBe(0);
});

test("quest 18: an elite's bar shows the HP it has left and goes with it", async ({ page }) => {
  await quiet(page);
  const i = await spawn(page, "oom", 200);
  await page.evaluate(`${ENEMIES}.hp[${i}] /= 2`);
  const bar = `${SCENE}.elites.bars[0]`;
  await page.waitForFunction(
    `${bar}.fill.visible && ${bar}.fill.displayWidth === ${bar}.track.displayWidth / 2`,
  );
  await page.evaluate(
    `(() => { const p = window.game.player; ${ENEMIES}.killInView(p.x, p.y, 480, 270); })()`,
  );
  await page.waitForFunction(`!${bar}.fill.visible && !${bar}.track.visible`);
});
