import { expect, test } from "@playwright/test";
import { quiet, SCENE } from "./quiet.pilot";
import { SAVE_KEY } from "./systems/save";
import { inState, openTitle, savePrs } from "./title.pilot";

// permissions.md in play; its rules are in domain/permissions.test.ts.

const RUN = `${SCENE}.run`;
const CHOICES = `[...${RUN}.choices]`;

test("quest 34: permissions.md, bought on the title, deals new cards with R and denies one with X", async ({
  page,
}) => {
  await savePrs(page, 30);
  await openTitle(page);
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  await inState(page, "rules");
  // Up from the first row wraps around to the last.
  await page.keyboard.press("ArrowUp");
  await page.keyboard.press("Enter");
  await page.waitForFunction(`JSON.parse(localStorage.getItem("${SAVE_KEY}")).rules?.permissions === 1`);
  await quiet(page);
  await page.evaluate(`void ${SCENE}.tokens.drop(window.game.player.x, window.game.player.y, 5)`);
  await inState(page, "levelup");
  const before = await page.evaluate<string[]>(CHOICES);
  await page.keyboard.press("KeyR");
  await page.waitForFunction(`${RUN}.permissions.asks === 1`);
  const asked = await page.evaluate<string[]>(CHOICES);
  expect(asked.filter((id) => before.includes(id))).toEqual([]);
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("KeyX");
  await page.waitForFunction(`${RUN}.permissions.denials === 1`);
  const denied = await page.evaluate<string[]>(CHOICES);
  expect([denied[0], denied[2]]).toEqual([asked[0], asked[2]]);
  expect(denied[1]).not.toBe(asked[1]);
  expect(await page.evaluate(`${RUN}.pending`)).toBe(1);
  // The highlight stays on the new card.
  await page.keyboard.press("Enter");
  await inState(page, "running");
  const id = denied[1];
  expect(await page.evaluate(`${RUN}.ranks["${id}"] ?? ${RUN}.upgrades["${id}"]`)).toBe(1);
});
