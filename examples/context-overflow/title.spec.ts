import { expect, type Page, test } from "@playwright/test";
import { RUN, SCENE } from "./site.pilot";
import { SAVE_KEY } from "./systems/save";
import { SETTINGS_KEY } from "./systems/settings";
import { inState, openRun, openTitle } from "./title.pilot";

test.describe.configure({ mode: "parallel" });

const saved = (page: Page, key: string) =>
  page.evaluate<unknown>(`JSON.parse(localStorage.getItem("${key}"))`);

async function press(page: Page, ...keys: string[]) {
  for (const key of keys) await page.keyboard.press(key);
}

/** Opens the settings from the title. */
async function openSettings(page: Page) {
  await openTitle(page);
  await press(page, "ArrowUp", "Enter");
  await inState(page, "settings");
}

/** Turns the setting `row` rows below the first one off, then starts a run in which no one spawns. */
async function runWithout(page: Page, row: number) {
  await openSettings(page);
  await press(page, ...Array<string>(row).fill("ArrowDown"), "ArrowLeft", "Escape");
  await inState(page, "title");
  await press(page, "ArrowDown", "Enter");
  await inState(page, "running");
  await page.evaluate(`${SCENE}.spawner.update = () => {}`);
}

test("quest 25: the game opens on the title, and START starts a run", async ({ page }) => {
  await openRun(page);
  await page.waitForFunction(`${RUN}.seconds > 0.2`);
});

test("quest 25: a rule bought from the title applies in the next run", async ({ page }) => {
  await page.addInitScript(`localStorage.setItem("${SAVE_KEY}", '{"prs":15}')`);
  await openTitle(page);
  await press(page, "ArrowDown", "Enter");
  await inState(page, "rules");
  await press(page, "Enter", "Escape");
  await inState(page, "title");
  expect(await saved(page, SAVE_KEY)).toMatchObject({ prs: 0, rules: { performance: 1 } });
  await press(page, "ArrowUp", "Enter");
  await inState(page, "running");
  expect(await page.evaluate<number>(`${RUN}.speed`)).toBeCloseTo(121);
});

test("quest 25: a volume changed in the settings is kept after a reload", async ({ page }) => {
  await openSettings(page);
  await press(page, "ArrowDown", "ArrowLeft", "ArrowLeft", "ArrowLeft", "Escape");
  await inState(page, "title");
  expect(await saved(page, SETTINGS_KEY)).toMatchObject({ sound: 10, music: 7 });
  await openSettings(page);
  await press(page, "ArrowDown", "ArrowRight", "Backspace");
  await inState(page, "title");
  expect(await saved(page, SETTINGS_KEY)).toMatchObject({ sound: 10, music: 8 });
});

test("quest 25: T on the pause screen ends the run with its PRs paid, and T again opens the title", async ({
  page,
}) => {
  await openRun(page);
  await page.evaluate(`${RUN}.ms = 125_000`);
  await press(page, "KeyT", "KeyP");
  await inState(page, "paused");
  await press(page, "KeyT");
  await inState(page, "crashed");
  expect(await saved(page, SAVE_KEY)).toMatchObject({ prs: 2 });
  await press(page, "KeyT");
  await inState(page, "title");
  await press(page, "Enter");
  await inState(page, "running");
  expect(await page.evaluate<number>(`${RUN}.seconds`)).toBeLessThan(60);
  expect(await saved(page, SAVE_KEY)).toMatchObject({ prs: 2 });
});

test("quest 25: a window that loses focus pauses the run, unless the setting is off", async ({ page }) => {
  await openRun(page);
  await page.evaluate(`window.dispatchEvent(new Event("blur"))`);
  await inState(page, "paused");
  await runWithout(page, 6);
  await page.evaluate(`window.dispatchEvent(new Event("blur"))`);
  const ms = await page.evaluate<number>(`${RUN}.ms`);
  await page.waitForFunction(`${RUN}.ms > ${ms + 200}`);
});

test("quest 25: damage numbers off shows none", async ({ page }) => {
  await runWithout(page, 5);
  const shown = `${SCENE}.children.list.some((o) => o.texture?.key === "digits" && o.visible)`;
  await page.evaluate(`${SCENE}.numbers.show(0, 0, 5, false)`);
  expect(await page.evaluate(shown)).toBe(false);
});

test("quest 25: flashes and screen shake off leave the camera still", async ({ page }) => {
  const hit = `(() => { const s = ${SCENE}, { shakeEffect, flashEffect } = s.cameras.main;
    s.hurtFlash.show(); s.pickUp("kill"); return [shakeEffect.isRunning, flashEffect.isRunning]; })()`;
  await openRun(page);
  expect(await page.evaluate(hit)).toEqual([true, true]);
  await runWithout(page, 3);
  expect(await page.evaluate(hit)).toEqual([true, false]);
  const leak = `${SCENE}.elites.leak.blast`;
  await page.evaluate(`${leak}.burst(0, 0)`);
  expect(await page.evaluate<number>(`${leak}.blast.alpha`)).toBeLessThan(0.5);
  await runWithout(page, 4);
  expect(await page.evaluate(hit)).toEqual([false, false]);
});
