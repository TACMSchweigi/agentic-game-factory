import { expect, type Page, test } from "@playwright/test";
import { shoot } from "../../tests/game";

// Times are run time (run.seconds), which a slow frame stretches less than the wall clock; the wall-clock timeouts
// leave room for a loaded machine.

test.describe.configure({ mode: "parallel" });

const SCENE = "window.game.run";
const RUN = `${SCENE}.run`;

type Run = {
  hp: number;
  maxHp: number;
  seconds: number;
  pending: number;
  xpToNext: number;
  speed: number;
  pickup: number;
  choices: string[];
  ranks: Record<string, number>;
  upgrades: Record<string, number>;
  dealt: Record<string, number>;
  /** Grep's cooldown in ms. */
  grep: number;
};

/** The run's state as a plain object: Playwright copies own fields only, never a getter like `seconds`. */
const run = (page: Page) =>
  page.evaluate(`(() => { const r = ${RUN}; return { ...r, choices: [...r.choices], ranks: { ...r.ranks },
    upgrades: { ...r.upgrades }, dealt: { ...r.dealt }, seconds: r.seconds, speed: r.speed, pickup: r.pickup,
    grep: r.cooldown("grep") } })()`) as Promise<Run>;

async function open(page: Page) {
  await page.goto("/examples/context-overflow/");
  await page.waitForFunction(`${RUN} && window.game.state === "running"`);
}

/**
 * Plays until the page-side expression `until` holds, picking a level-up option whenever one is offered: a level-up
 * stops the run clock until a pick. `pick` chooses the option's index from the offer (default: option 1).
 */
async function play(
  page: Page,
  until: string,
  timeout = 60_000,
  pick: (choices: string[]) => number = () => 0,
) {
  const deadline = Date.now() + timeout;
  for (;;) {
    const handle = await page.waitForFunction(
      `(${until}) ? "done" : window.game.state === "levelup" && ${RUN}.choices.length ? "levelup" : false`,
      undefined,
      { timeout: Math.max(1, deadline - Date.now()) },
    );
    if ((await handle.jsonValue()) === "done") return;
    const { choices, pending } = await run(page);
    await page.keyboard.press(`Digit${pick(choices) + 1}`);
    await page.waitForFunction(`window.game.state !== "levelup" || ${RUN}.pending < ${pending}`, undefined, {
      timeout: Math.max(1, deadline - Date.now()),
    });
  }
}

/** Keeps Hakui alive for a test that is about something other than crashing. */
const immortal = (page: Page) => page.evaluate(`${RUN}.hp = ${RUN}.maxHp = 1e9`);

test("quest 1: D moves Hakui right across the tiled floor", async ({ page }, testInfo) => {
  await open(page);
  const before = await page.evaluate<number>("window.game.player.x");
  await page.keyboard.down("KeyD");
  await page.waitForTimeout(1000);
  await page.keyboard.up("KeyD");
  const x = await page.evaluate<number>("window.game.player.x");
  expect(x).toBeGreaterThan(before);
  expect(await page.evaluate<number>(`${SCENE}.cameras.main.midPoint.x`)).toBeCloseTo(x, -1);
  await page.locator("canvas").screenshot({ path: testInfo.outputPath("quest1-floor.png") });
  await shoot(page);
  // The floor's code shows wherever Hakui stands, sparse on purpose: its pixels lie on the ramp from the background
  // #1e1f22 to the glyphs' #42454b, as the letters have soft edges. Measured 0.66-0.8%, and 0.12% with the floor hidden.
  const glyphs = await page.evaluate(() => {
    const pixels = window.shot.data;
    let count = 0;
    for (let i = 0; i < pixels.length; i += 4) {
      const ink = (pixels[i] - 0x1e) / 0x24;
      const green = Math.abs(pixels[i + 1] - 0x1f - ink * 0x26);
      const blue = Math.abs(pixels[i + 2] - 0x22 - ink * 0x29);
      if (ink > 0.3 && ink <= 1 && green <= 1 && blue <= 1) count++;
    }
    return count / (pixels.length / 4);
  });
  expect(glyphs).toBeGreaterThan(0.004);
});

test("quest 2: an idle Hakui crashes within 30 s, and R starts a new run", async ({ page }) => {
  test.setTimeout(120_000);
  await open(page);
  // Uptime heals and raises max HP, which would only delay the crash this test waits for.
  const notUptime = (choices: string[]) =>
    Math.max(
      0,
      choices.findIndex((id) => id !== "uptime"),
    );
  await play(page, `window.game.state === "crashed" || ${RUN}.seconds > 30`, 100_000, notUptime);
  expect(await page.evaluate<string>("window.game.state")).toBe("crashed");
  expect((await run(page)).seconds).toBeLessThanOrEqual(30);
  await page.keyboard.press("KeyR");
  await page.waitForFunction(`window.game.state === "running" && ${RUN}.seconds < 5`);
  const fresh = await run(page);
  expect(fresh.hp).toBe(fresh.maxHp);
  expect(fresh.hp).toBeGreaterThan(0);
});

test("quest 3: Grep kills within 5 s, and the pools keep the display list's size", async ({ page }) => {
  test.setTimeout(90_000);
  await open(page);
  await immortal(page);
  const children = () => page.evaluate(`${SCENE}.children.length`);
  await play(page, `${RUN}.seconds >= 1 && window.game.state === "running"`);
  const early = await children();
  await play(page, `${RUN}.seconds >= 5`);
  expect(await page.evaluate<number>("window.game.kills")).toBeGreaterThan(0);
  await play(page, `${RUN}.seconds >= 15 && window.game.state === "running"`);
  expect(await children()).toBe(early);
  // An enemy left far behind frees its pool slot, so a long run never fills the pool.
  const far = await page.evaluate<number>(
    `${SCENE}.enemies.spawn("npe", window.game.player.x + 3000, window.game.player.y)`,
  );
  await play(page, `!${SCENE}.enemies.alive[${far}]`, 5000);
});

test("quest 4: a kill's token reaches the XP bar", async ({ page }) => {
  await open(page);
  // An exception right next to Hakui: Grep kills it, and its token drops inside the pickup radius.
  await page.evaluate(`${SCENE}.enemies.spawn("npe", window.game.player.x + 20, window.game.player.y)`);
  await page.waitForFunction(`${RUN}.kills > 0 && (${RUN}.xp > 0 || ${RUN}.level > 1)`);
});

/** Drops a full XP bar of tokens 30 px from Hakui: inside the pickup radius (40), outside the collect radius (8). */
const fillBar = (page: Page) =>
  page.evaluate(`${SCENE}.tokens.drop(window.game.player.x + 30, window.game.player.y, ${RUN}.xpToNext)`);

test("quest 4: a full XP bar stops the run on a level-up, and each upgrade changes its stat", async ({
  page,
}) => {
  test.setTimeout(60_000);
  await open(page);
  await immortal(page);
  const changes: Record<string, (was: Run, now: Run) => boolean> = {
    inference: (was, now) => now.speed > was.speed,
    retrieval: (was, now) => now.pickup > was.pickup,
    tier: (was, now) => now.grep < was.grep,
    uptime: (was, now) => now.maxHp === was.maxHp + 20,
  };
  for (const [id, changed] of Object.entries(changes)) {
    await fillBar(page);
    await page.waitForFunction(`window.game.state === "levelup" && ${RUN}.choices.length === 3`);
    const was = await run(page);
    await page.waitForTimeout(300);
    expect((await run(page)).seconds, "the run clock stands still on a level-up").toBe(was.seconds);
    await page.evaluate(`${RUN}.choices[0] = "${id}"`);
    await page.keyboard.press("Digit1");
    await page.waitForFunction(`${RUN}.pending < ${was.pending}`);
    const now = await run(page);
    expect(now.upgrades[id], id).toBe(was.upgrades[id] + 1);
    expect(changed(was, now), id).toBe(true);
    await play(page, `window.game.state === "running"`);
  }
});

test("quest 5: Grep, Edit, Bash and Subagent each deal damage, and the HUD shows their icons", async ({
  page,
}, testInfo) => {
  test.setTimeout(90_000);
  await open(page);
  await immortal(page);
  // Five level-ups onto all four skills can overflow the context window, and play() answers no /compact.
  await noLevelUp(page);
  await page.evaluate(`for (const id of ["edit", "bash", "subagent"]) {
    const r = ${RUN}; r.choices.length = 0; r.choices.push(id); r.choose(0); }`);
  // A ring of exceptions close around Hakui, again every second of run time, so every skill has targets in reach.
  const ring = `{ const { x, y } = window.game.player;
    for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2, d = 24 + (i % 3) * 16;
      ${SCENE}.enemies.spawn("npe", x + Math.cos(a) * d, y + Math.sin(a) * d); } }`;
  const all = `Object.values(${RUN}.dealt).every((d) => d > 0)`;
  for (let second = 0; second < 6; second++) {
    await page.evaluate(ring);
    const until = (await run(page)).seconds + 1;
    await play(page, `${RUN}.seconds >= ${until} && window.game.state === "running"`);
  }
  await play(page, all, 10_000);
  const dealt = (await run(page)).dealt;
  for (const id of ["grep", "edit", "bash", "subagent"]) expect(dealt[id], id).toBeGreaterThan(0);
  const icons = await page.evaluate(`(() => {
    const flat = (list) => list.flatMap((o) => [o, ...(o.list ? flat(o.list) : [])]);
    const skills = ["icon-grep", "icon-edit", "icon-bash", "icon-subagent"];
    return flat(${SCENE}.children.list).filter((o) => o.visible && skills.includes(o.texture?.key))
      .map((o) => o.texture.key);
  })()`);
  expect(new Set(icons as string[])).toEqual(
    new Set(["icon-grep", "icon-edit", "icon-bash", "icon-subagent"]),
  );
  await page.locator("canvas").screenshot({ path: testInfo.outputPath("quest5-skills.png") });
});

test("a hit on an exception shows its damage, and a hit on Hakui turns it red", async ({ page }) => {
  await open(page);
  // Grep's 10 damage kills an exception in one hit: its number is two digits.
  await page.evaluate(`${SCENE}.enemies.spawn("npe", window.game.player.x + 40, window.game.player.y)`);
  // In one look: under load the number has faded by the time of a second call.
  await page.waitForFunction(`${RUN}.kills > 0 &&
    ${SCENE}.children.list.filter((o) => o.visible && o.texture?.key === "digits").length >= 2`);
  await page.evaluate(`${RUN}.ranks.grep = 0;
    ${SCENE}.enemies.spawn("npe", window.game.player.x + 4, window.game.player.y)`);
  await page.waitForFunction(`${RUN}.hp < ${RUN}.maxHp`);
  await page.waitForFunction(
    `window.game.player.tintMode === 1 && window.game.player.tintTopLeft === 0xe05555`,
  );
});

const away = (i: number | string) =>
  `Math.hypot(${SCENE}.enemies.sprites[${i}].x - window.game.player.x, ${SCENE}.enemies.sprites[${i}].y - window.game.player.y)`;

/** Keeps tokens on the floor, so a test's kills never open the level-up panel. */
const noLevelUp = (page: Page) => page.evaluate(`${RUN}.collect = () => false`);

test("Edit throws the exceptions just past its blade back, away from Hakui", async ({ page }) => {
  await open(page);
  await immortal(page);
  // An NPE 44 px in front of Hakui: past the blade's 34 px reach, inside its shove. Edit, the only skill, swipes now.
  const i = await page.evaluate<number>(`(() => { const i = ${SCENE}.enemies.spawn("npe",
    window.game.player.x + 44, window.game.player.y); ${RUN}.ranks.grep = 0; ${RUN}.ranks.edit = 1; return i; })()`);
  // Without a push it only walks closer.
  await page.waitForFunction(`${away(i)} > 56`, undefined, { timeout: 5000 });
});

test("Subagent's spun-up drones kill an NPE in one hit and throw the ones beside it back", async ({
  page,
}) => {
  await open(page);
  await immortal(page);
  await noLevelUp(page);
  await page.evaluate(`${RUN}.ranks.grep = 0; ${RUN}.ranks.subagent = 1`);
  // The burst holds at its peak from 600 to 2100 ms in: the NPEs come in the same call that sees it, as under load a
  // second call lands after the peak. Those at 40 px sit in the drones' reach, those at 50 px only in their shove.
  await page.waitForFunction(`(() => { const { burst } = ${SCENE}.skills.subagent;
    if (burst < 700 || burst > 1200) return false;
    const e = ${SCENE}.enemies, damage = e.damage.bind(e);
    window.hits = []; window.outer = [];
    e.damage = (i, amount) => { window.hits.push(amount); return damage(i, amount); };
    const { x, y } = window.game.player;
    for (let k = 0; k < 16; k++) { const a = (k / 16) * Math.PI * 2;
      e.spawn("npe", x + Math.cos(a) * 40, y + Math.sin(a) * 40);
      window.outer.push(e.spawn("npe", x + Math.cos(a) * 50, y + Math.sin(a) * 50)); } return true; })()`);
  await page.waitForFunction(`window.hits.length >= 2`);
  const hits = await page.evaluate<number[]>(`window.hits.slice(0, 2)`);
  // A rank 1 drone at its peak deals twice its 5: an NPE's 10 HP.
  expect(Math.min(...hits)).toBeGreaterThanOrEqual(10);
  await page.waitForFunction(
    `window.outer.some((i) => ${SCENE}.enemies.alive[i] && ${away("i")} > 60)`,
    undefined,
    {
      timeout: 5000,
    },
  );
});
