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

test("quest 18: a StackOverflowError doubles at 75, 50 and 25% HP, each copy with the HP left, and leaves one chest", async ({
  page,
}) => {
  await quiet(page);
  await spawn(page, "soe", 250);
  // Every member takes one hit of 60 a round: more than the 40 to its next split, which no hit skips.
  const rounds = await page.evaluate<[number[], number][]>(`(() => {
    const e = ${ENEMIES}, rounds = [];
    for (let n = 0; n < 4; n++) {
      const family = [...e.alive.keys()].filter((i) => e.alive[i]);
      for (const i of family) e.damage(i, 60);
      rounds.push([[...e.alive.keys()].filter((i) => e.alive[i]).map((i) => e.hp[i]), ${CHESTS}.length]);
    }
    return rounds; })()`);
  expect(rounds).toEqual([
    [Array(2).fill(120), 0],
    [Array(4).fill(80), 0],
    [Array(8).fill(40), 0],
    [[], 1],
  ]);
});

test("quest 18: a StackOverflowError's walking copies move apart", async ({ page }) => {
  await quiet(page);
  const i = await spawn(page, "soe", 250);
  await page.evaluate(`${ENEMIES}.damage(${i}, 60)`);
  const gap = `(() => { const [a, b] = ${ENEMIES}.sprites.filter((s, i) => ${ENEMIES}.alive[i]);
    return Math.hypot(a.x - b.x, a.y - b.y); })()`;
  expect(await page.evaluate<number>(gap)).toBeLessThan(30);
  // No one charges: a dash would part them too.
  await page.waitForFunction(`!${ENEMIES}.fresh.some((f, i) => f && ${ENEMIES}.alive[i])`);
  await page.evaluate(`${SCENE}.elites.recursion.charges.forEach((c) => (c.left = 1e9))`);
  const start = await page.evaluate<number>(`${RUN}.ms`);
  await page.waitForFunction(`${RUN}.ms > ${start + 1500}`);
  expect(await page.evaluate<number>(gap)).toBeGreaterThan(40);
});

test("quest 18: a StackOverflowError dashes past where Hakui stood when it aimed", async ({ page }) => {
  await quiet(page);
  const i = await spawn(page, "soe", 150);
  const phase = `${SCENE}.elites.recursion.charges[${i}].phase`;
  // It aims soon: after its longest walk it would stand on Hakui, with no side to dash to.
  await page.waitForFunction(`!${ENEMIES}.fresh[${i}]`);
  await page.evaluate(`${SCENE}.elites.recursion.charges[${i}].left = 100`);
  await page.waitForFunction(`${phase} === "aim"`);
  const aimed = await page.evaluate<number>(`${ENEMIES}.sprites[${i}].x`);
  await page.waitForFunction(`${phase} === "walk"`);
  const moved = aimed - (await page.evaluate<number>(`${ENEMIES}.sprites[${i}].x`));
  expect(moved).toBeGreaterThan(180);
  expect(moved).toBeLessThan(220);
});

test("quest 18: a dazed StackOverflowError takes double damage", async ({ page }) => {
  await quiet(page);
  const i = await spawn(page, "soe", 120);
  await page.waitForFunction(`!${ENEMIES}.fresh[${i}]`);
  await page.evaluate(
    `(() => { const c = ${SCENE}.elites.recursion.charges[${i}]; c.round = 4; c.phase = "dash"; c.left = 1; c.dashes = 1; })()`,
  );
  await page.waitForFunction(
    `${SCENE}.elites.recursion.charges[${i}].phase === "dazed" && ${ENEMIES}.weak[${i}]`,
  );
  await page.evaluate(`${RUN}.ranks.grep = 1`);
  await page.waitForFunction(`${RUN}.dealt.grep > 0`);
  const [dealt, damage] = await page.evaluate<number[]>(`[${RUN}.dealt.grep, ${RUN}.damage("grep")]`);
  expect(dealt).toBe(2 * damage);
});

const XP = `${SCENE}.tokens.value.reduce((sum, v, i) => sum + (${SCENE}.tokens.alive[i] ? v : 0), 0)`;

test("quest 18: an OutOfMemoryError eats tokens, heals and swells, and leaves what it ate when it dies", async ({
  page,
}) => {
  await quiet(page);
  const i = await spawn(page, "oom", 300);
  await page.evaluate(`(() => { const { x, y } = ${ENEMIES}.sprites[${i}]; ${ENEMIES}.hp[${i}] = 500;
    for (let n = 0; n < 10; n++) ${SCENE}.tokens.drop(x + 60, y + n * 8 - 40, 2); })()`);
  await page.waitForFunction(`${ENEMIES}.hp[${i}] >= 530`);
  const [onField, eaten, scale] = await page.evaluate<number[]>(
    `[${XP}, ${SCENE}.elites.leak.heap.xp, ${ENEMIES}.sprites[${i}].scale]`,
  );
  expect(eaten).toBeGreaterThanOrEqual(6);
  expect(onField + eaten).toBe(20);
  expect(scale).toBeGreaterThan(1);
  // Read in the frame of the kill; 40 is its own drop.
  const left = await page.evaluate<number>(`(() => { const p = window.game.player;
    ${ENEMIES}.killInView(p.x, p.y, 480, 270); return ${XP}; })()`);
  expect(left).toBeCloseTo(20 + 40, 3);
});

for (const [where, dx, hurt] of [
  ["inside", 70, 20],
  ["outside", 120, 0],
] as const)
  test(`quest 18: a heap dump costs ${hurt} HP ${where} its circle`, async ({ page }) => {
    await quiet(page);
    const i = await spawn(page, "oom", dx);
    await page.waitForFunction(`!${ENEMIES}.fresh[${i}]`);
    await page.evaluate(`${RUN}.hp = ${RUN}.maxHp = 1000; ${SCENE}.elites.leak.heap.untilDump = 1200`);
    await page.waitForFunction(`${SCENE}.elites.leak.heap.untilDump > 5000`);
    expect(await page.evaluate<number>(`${RUN}.hp`)).toBe(1000 - hurt);
  });

for (const [what, moves, hurt] of [
  ["hits a Hakui that stays", false, 20],
  ["misses a Hakui that walks off", true, 0],
] as const)
  test(`quest 18: a heap dump's aftershock ${what}`, async ({ page }) => {
    await quiet(page);
    const i = await spawn(page, "oom", 160);
    await page.waitForFunction(`!${ENEMIES}.fresh[${i}]`);
    await page.evaluate(`${RUN}.hp = ${RUN}.maxHp = 1000; ${SCENE}.elites.leak.heap.untilDump = 100`);
    await page.waitForFunction(`${SCENE}.elites.leak.heap.untilShock > 0`);
    if (moves) await page.keyboard.down("KeyA");
    await page.waitForFunction(`${SCENE}.elites.leak.heap.untilShock === 0`);
    await page.keyboard.up("KeyA");
    expect(await page.evaluate<number>(`${RUN}.hp`)).toBe(1000 - hurt);
  });
