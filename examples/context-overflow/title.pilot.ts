// What the browser tests share to get past the start screen.
import type { Page } from "@playwright/test";
import { SAVE_KEY } from "./systems/save";

export const inState = (page: Page, state: string) =>
  page.waitForFunction(`window.game?.state === "${state}"`);

/** Opens the game's first page with `prs` merged PRs saved; a reload keeps what the game saved since. */
export const savePrs = (page: Page, prs: number) =>
  page.addInitScript(
    `localStorage.getItem("${SAVE_KEY}") ?? localStorage.setItem("${SAVE_KEY}", '{"prs":${prs}}')`,
  );

export async function openTitle(page: Page) {
  await page.goto("/examples/context-overflow/");
  await inState(page, "title");
}

/** Opens the game and starts a run from the title. */
export async function openRun(page: Page) {
  await openTitle(page);
  await page.keyboard.press("Enter");
  await inState(page, "running");
}
