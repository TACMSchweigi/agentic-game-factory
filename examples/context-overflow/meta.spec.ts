import { expect, type Page, test } from "@playwright/test";
import { SAVE_KEY } from "./systems/save";

test.describe.configure({ mode: "parallel" });

const SCENE = "window.game.run";
const RUN = `${SCENE}.run`;

async function open(page: Page) {
  await page.goto("/examples/context-overflow/");
  await page.waitForFunction(`${RUN} && window.game.state === "running"`);
}

/** Crashes the run after `seconds` survived and `kills` kills; the PRs it earned. */
async function crash(page: Page, seconds: number, kills: number) {
  await page.evaluate(`(() => { const r = ${RUN}; r.ms = ${seconds * 1000}; r.kills = ${kills};
    r.invulnerableUntil = 0; r.hurt(r.hp); })()`);
  await page.waitForFunction(`window.game.state === "crashed"`);
  return page.evaluate<number>(`${SCENE}.between.earned`);
}

test("quest 13: the merged PRs of two crashed runs add up after a reload", async ({ page }) => {
  await open(page);
  expect(await crash(page, 125, 1000)).toBe(4);
  await page.keyboard.press("KeyR");
  await page.waitForFunction(`window.game.state === "running"`);
  expect(await crash(page, 61, 0)).toBe(1);
  await page.reload();
  await page.waitForFunction(`${RUN} && window.game.state === "running"`);
  expect(await crash(page, 0, 0)).toBe(0);
  expect(await page.evaluate<number>(`${SCENE}.between.total`)).toBe(5);
});

test("quest 13: a corrupt save starts fresh without an error", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => message.type() === "error" && errors.push(message.text()));
  await page.addInitScript(`localStorage.setItem("${SAVE_KEY}", "{not json")`);
  await open(page);
  await crash(page, 60, 0);
  expect(await page.evaluate<number>(`${SCENE}.between.total`)).toBe(1);
  expect(await page.evaluate(`JSON.parse(localStorage.getItem("${SAVE_KEY}")).prs`)).toBe(1);
  expect(errors).toEqual([]);
});

test("quest 13: at 30:00 System.exit hunts Hakui down through a GC pause and pays 10 PRs more", async ({
  page,
}) => {
  await open(page);
  // Hakui cannot die from anything else, and the director sends no one.
  await page.evaluate(`(() => { const s = ${SCENE}, r = s.run; r.hp = r.maxHp = 1e9; r.ranks.grep = 0;
    s.spawner.update = () => {}; r.ms = 1800 * 1000 - 500; })()`);
  await page.waitForFunction(`window.game.state === "crashed"`, undefined, { timeout: 10_000 });
  // 30:00 starts a GC pause; a System.exit frozen by it would arrive about 1.5 s later.
  expect(await page.evaluate<number>(`${RUN}.seconds`)).toBeLessThan(1802.5);
  expect(await page.evaluate<boolean>(`${RUN}.exited`)).toBe(true);
  expect(await page.evaluate<number>(`${SCENE}.between.earned`)).toBe(30 + 10);
});

test("quest 13: no build outruns System.exit", async ({ page }) => {
  await open(page);
  // Faster inference x12: 430 px/s, beyond System.exit's start speed.
  await page.evaluate(`(() => { const s = ${SCENE}, r = s.run; r.hp = r.maxHp = 1e9; r.ranks.grep = 0;
    r.upgrades.inference = 12; s.spawner.update = () => {}; r.ms = 1800 * 1000; })()`);
  await page.keyboard.down("KeyD");
  await page.waitForFunction(`window.game.state === "crashed"`, undefined, { timeout: 15_000 });
  await page.keyboard.up("KeyD");
  expect(await page.evaluate<boolean>(`${RUN}.exited`)).toBe(true);
});
