// What the browser tests share to get past the start screen.
import type { Page } from "@playwright/test";

export const inState = (page: Page, state: string) =>
  page.waitForFunction(`window.game?.state === "${state}"`);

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
