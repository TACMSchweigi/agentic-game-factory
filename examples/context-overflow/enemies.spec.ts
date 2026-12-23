import { expect, type Page, test } from "@playwright/test";
import { ENEMIES } from "./domain/enemies";
import { GC_PAUSES } from "./domain/gc";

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
    s.spawner.update = () => {}; const e = s.enemies; for (let i = 0; i < e.alive.length; i++) e.alive[i] = 0;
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
  await page.keyboard.down("KeyD");
  // Watched from inside the page: on a busy machine a second call arrives after the stun.
  const { x, pushed, stunned, later } = await page.evaluate<{
    x: number;
    pushed: number;
    stunned: boolean;
    later: number;
  }>(`(async () => { const r = ${RUN}, p = window.game.player;
    const until = (done) => new Promise((ok) => { const look = () => done() ? ok() : requestAnimationFrame(look); look(); });
    const x = p.x;
    ${SCENE}.enemies.spawn("checked", x + 12, p.y);
    await until(() => r.stunned);
    const hit = r.ms;
    await until(() => r.ms >= hit + 250);
    const pushed = p.x, stunned = r.stunned;
    await until(() => r.ms >= hit + 400);
    return { x, pushed, stunned, later: p.x }; })()`);
  expect(pushed).toBeLessThan(x);
  expect(stunned).toBe(true);
  expect(later).toBeLessThanOrEqual(pushed + 1);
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

test("quest 11: an IndexOutOfBoundsException's shot flies straight on past where Hakui stood", async ({
  page,
}) => {
  await quiet(page);
  const { x, y } = await page.evaluate<{ x: number; y: number }>(
    "({ x: window.game.player.x, y: window.game.player.y })",
  );
  await page.evaluate(`${SCENE}.enemies.spawn("ioob", ${x + 100}, ${y})`);
  await page.waitForFunction(`${SCENE}.bullets.alive.includes(1)`);
  // Hakui steps out of the line of fire; a homing shot would turn after it.
  await page.keyboard.down("KeyW");
  const shot = `(() => { const b = ${SCENE}.bullets, i = b.alive.indexOf(1); return i < 0 ? undefined : b.sprites[i]; })()`;
  await page.waitForFunction(`(${shot})?.x < ${x - 40}`);
  await page.keyboard.up("KeyW");
  expect(await page.evaluate<number>(`(${shot}).y`)).toBeCloseTo(y, 0);
});

/**
 * Lets an IndexOutOfBoundsException 150 px to the right of a Hakui walking up fire at run time `ms`, and follows its
 * shots until the last is gone: per shot how near it came to Hakui, and the angle between its flight and Hakui each
 * frame, with its heading.
 */
async function volley(page: Page, ms: number) {
  await quiet(page);
  await page.keyboard.down("KeyW");
  await page.waitForFunction("window.game.player.y < -10");
  const shots = await page.evaluate<{ near: number; heading: number[]; off: number[] }[]>(`(async () => {
    const s = ${SCENE}, b = s.bullets, e = s.enemies, p = window.game.player;
    // No block of code or build site in Hakui's way.
    s.blocks.push = () => {}; s.builds.update = () => false;
    s.run.ms = ${ms}; const i = e.spawn("ioob", p.x + 150, p.y); e.timer[i] = 1;
    const frame = () => new Promise((ok) => requestAnimationFrame(ok));
    while (!b.alive.includes(1)) await frame();
    e.alive[i] = 0;
    const shots = [];
    while (b.alive.includes(1)) {
      for (let k = 0; k < b.alive.length; k++) {
        if (!b.alive[k]) continue;
        const shot = (shots[k] ??= { near: Infinity, heading: [], off: [] });
        const dx = p.x - b.sprites[k].x, dy = p.y - b.sprites[k].y;
        const heading = Math.atan2(b.vy[k], b.vx[k]), off = Math.atan2(dy, dx) - heading;
        shot.near = Math.min(shot.near, Math.hypot(dx, dy));
        shot.heading.push(heading);
        shot.off.push(Math.abs(Math.atan2(Math.sin(off), Math.cos(off))));
      }
      await frame();
    }
    return shots; })()`);
  await page.keyboard.up("KeyW");
  return shots;
}

const VOLLEY_MS = ENEMIES.ioob.ranged!.volley! * 1000;

test("quest 23: an IndexOutOfBoundsException fires one shot before its volleys start", async ({ page }) => {
  expect(await volley(page, VOLLEY_MS - 5000)).toHaveLength(1);
});

test("quest 23: a volley's second shot meets a walking Hakui, its third turns homing", async ({ page }) => {
  const shots = await volley(page, VOLLEY_MS);
  expect(shots).toHaveLength(3);
  const [straight, ahead, homing] = shots;
  const turned = (headings: number[]) => Math.max(...headings) - Math.min(...headings);
  expect(straight.near).toBeGreaterThan(30);
  expect(turned(straight.heading)).toBe(0);
  // Shot and Hakui touch at 8 px; one frame before that is the nearest the test sees.
  expect(ahead.near).toBeLessThan(20);
  expect(turned(ahead.heading)).toBe(0);
  const start = homing.heading.findIndex((heading) => heading !== homing.heading[0]);
  expect(start).toBeGreaterThan(5);
  expect(homing.off[start - 1]).toBeGreaterThan(0.5);
  expect(homing.off.at(-1)).toBeLessThan(0.2);
});

test("quest 11: a ClassCastException dodges its first hit by teleporting next to Hakui, outside its body", async ({
  page,
}) => {
  await quiet(page);
  const i = await page.evaluate<number>(
    `${SCENE}.enemies.spawn("classcast", window.game.player.x + 80, window.game.player.y)`,
  );
  const hp = await page.evaluate<number>(`${SCENE}.enemies.hp[${i}]`);
  const distance = `Math.hypot(${SCENE}.enemies.sprites[${i}].x - window.game.player.x, ${SCENE}.enemies.sprites[${i}].y - window.game.player.y)`;
  await page.evaluate(`${SCENE}.enemies.damage(${i}, 5)`);
  expect(await page.evaluate<number>(`${SCENE}.enemies.hp[${i}]`)).toBe(hp);
  const next = await page.evaluate<number>(distance);
  expect(next).toBeGreaterThan(12);
  expect(next).toBeLessThan(30);
  await page.evaluate(`${SCENE}.enemies.damage(${i}, 5)`);
  expect(await page.evaluate<number>(`${SCENE}.enemies.hp[${i}]`)).toBe(hp - 5);
});

test("quest 11: a ClassCastException on Hakui's centre still dodges out of its body", async ({ page }) => {
  await quiet(page);
  const distance = await page.evaluate<number>(`(() => {
    const { x, y } = window.game.player, e = ${SCENE}.enemies;
    const i = e.spawn("classcast", x, y);
    e.damage(i, 5);
    return Math.hypot(e.sprites[i].x - x, e.sprites[i].y - y);
  })()`);
  expect(distance).toBeGreaterThan(12);
});

test("quest 12: a GC pause freezes every enemy while Hakui keeps moving", async ({ page }) => {
  await quiet(page);
  await page.evaluate(`(() => { const { x, y } = window.game.player, e = ${SCENE}.enemies;
    e.spawn("npe", x + 150, y); e.spawn("runtime", x - 150, y); e.spawn("ioob", x, y + 150);
    ${RUN}.ms = 89_700; })()`);
  const positions = `${SCENE}.enemies.sprites.filter((s, i) => ${SCENE}.enemies.alive[i]).map((s) => [s.x, s.y])`;
  await page.waitForFunction(`${RUN}.ms >= 90_050`);
  const frozen = await page.evaluate<number[][]>(positions);
  const hakui = await page.evaluate<number>("window.game.player.x");
  await page.keyboard.down("D");
  await page.waitForFunction(`${RUN}.ms >= 91_200`);
  await page.keyboard.up("D");
  expect(await page.evaluate<number[][]>(positions)).toEqual(frozen);
  expect(await page.evaluate<number>("window.game.player.x")).toBeGreaterThan(hakui + 20);
  await page.waitForFunction(`${RUN}.ms >= 91_800`);
  expect(await page.evaluate<number[][]>(positions)).not.toEqual(frozen);
});

test("quest 22: a GC pause merges the tokens on the field into fewer with the same XP", async ({ page }) => {
  await quiet(page);
  const live = `(() => { const t = ${SCENE}.tokens; let n = 0, xp = 0;
    for (let i = 0; i < t.alive.length; i++) if (t.alive[i]) { n++; xp += t.value[i]; } return [n, xp]; })()`;
  await page.evaluate(`(() => { const { x, y } = window.game.player, t = ${SCENE}.tokens;
    for (let i = 0; i < t.alive.length; i++) t.alive[i] = 0;
    for (let c = 0; c < 6; c++) for (let n = 0; n < 10; n++) t.drop(x + 150 + c * 60, y - 120, 1);
    ${RUN}.ms = 89_800; })()`);
  expect(await page.evaluate<number[]>(live)).toEqual([60, 60]);
  await page.waitForFunction(`${RUN}.ms >= 90_100`);
  const [count, xp] = await page.evaluate<number[]>(live);
  expect(count).toBeLessThan(60);
  expect(xp).toBe(60);
});

test("quest 21: a full GC heals a wounded enemy to full HP", async ({ page }) => {
  await quiet(page);
  const full = GC_PAUSES.find((pause) => pause.full)!;
  const { hp, max } = await page.evaluate<{ hp: number; max: number }>(`(async () => {
    const e = ${SCENE}.enemies, p = window.game.player, r = ${RUN};
    const i = e.spawn("checked", p.x + 200, p.y); e.damage(i, 30); r.ms = ${full.at - 300};
    await new Promise((ok) => { const look = () => r.ms > ${full.at - 200} ? ok() : requestAnimationFrame(look); look(); });
    window.wounded = i; return { hp: e.hp[i], max: e.maxHp[i] }; })()`);
  expect(hp).toBeLessThan(max);
  await page.waitForFunction(`${RUN}.ms > ${full.at + 100}`);
  expect(await page.evaluate<number>(`${SCENE}.enemies.hp[window.wounded]`)).toBe(max);
});

test("quest 12: a hit enemy flashes white, then shows its colours again", async ({ page }) => {
  await quiet(page);
  const i = await page.evaluate<number>(
    `${SCENE}.enemies.spawn("checked", window.game.player.x + 120, window.game.player.y)`,
  );
  const sprite = `${SCENE}.enemies.sprites[${i}]`;
  await page.evaluate(`${SCENE}.enemies.damage(${i}, 1)`);
  // Phaser.TintModes: MULTIPLY 0 shows the texture's own colours, FILL 1 paints every pixel with the tint.
  expect(await page.evaluate<number[]>(`[${sprite}.tintMode, ${sprite}.tint]`)).toEqual([1, 0xffffff]);
  await page.waitForTimeout(300);
  expect(await page.evaluate<number>(`${sprite}.tintMode`)).toBe(0);
});

test("quest 12: the STOP-THE-WORLD banner leaves with the running game", async ({ page }) => {
  await quiet(page);
  await page.evaluate(`${RUN}.ms = 89_900`);
  await page.waitForFunction(`${SCENE}.gcBanner.text.visible`);
  await page.keyboard.press("Escape");
  await page.waitForFunction(`window.game.state === "paused"`);
  await page.waitForTimeout(100);
  expect(await page.evaluate<boolean>(`${SCENE}.gcBanner.text.visible`)).toBe(false);
});
