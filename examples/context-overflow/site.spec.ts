import { expect, type Page, test } from "@playwright/test";
import { BODY, build, HAKUI, LINE_H, openSite, type Piece, RUN, SCENE, shot, SITE } from "./site.pilot";

test.describe.configure({ mode: "parallel" });

const numbers = (page: Page) =>
  page.evaluate<{ cooldown: number; speed: number; owned: number }>(
    `({ cooldown: ${RUN}.cooldown("grep"), speed: ${RUN}.speed, owned: ${RUN}.artifacts.owned.length })`,
  );

test("quest 16: the site opens off-screen, and an arrow points to it", async ({ page }, testInfo) => {
  await openSite(page, "react");
  const { dx, dy } = await page.evaluate<{ dx: number; dy: number }>(
    `({ dx: Math.abs(${SITE}.x + 370 - ${HAKUI}.x), dy: Math.abs(${SITE}.y + 150 - ${HAKUI}.y) })`,
  );
  expect(dx >= 480 + 370 || dy >= 270 + 150, `${dx}, ${dy} lies outside the view`).toBe(true);
  await page.waitForFunction(`${SCENE}.builds.pointer.arrow.visible`);
  await shot(page, testInfo.outputPath("quest16-arrow.png"));
  await page.evaluate(`void ${HAKUI}.setPosition(${SITE}.x + 370, ${SITE}.y + 70)`);
  await page.waitForFunction(`!${SCENE}.builds.pointer.arrow.visible`);
  await page.waitForTimeout(100);
  await shot(page, testInfo.outputPath("quest16-site.png"));
});

test("quest 16: the right order builds, and the artifact's bonus and drawback apply", async ({
  page,
}, testInfo) => {
  test.setTimeout(90_000);
  await openSite(page, "react");
  const before = await numbers(page);
  await build(page, [0, 1, 2]);
  expect(await page.evaluate(`${SITE}.state`)).toBe("built");
  await shot(page, testInfo.outputPath("quest16-built.png"));
  await page.waitForFunction(`window.game.state === "artifact"`);
  await page.waitForTimeout(100);
  await shot(page, testInfo.outputPath("quest16-card.png"));
  expect((await numbers(page)).owned, "nothing applies before the pick").toBe(0);
  await page.keyboard.press("Digit1");
  await page.waitForFunction(`window.game.state === "running"`);
  const after = await numbers(page);
  expect(after.cooldown).toBeCloseTo(before.cooldown * 0.75);
  expect(after.speed).toBeCloseTo(before.speed * 0.85);
  await page.waitForTimeout(1000);
  expect(await page.evaluate("window.game.state"), "the card comes once").toBe("running");
  await page.keyboard.press("Escape");
  const box = (await page.locator("canvas").boundingBox())!;
  await page.mouse.move(box.x + (box.width * 935) / 960, box.y + (box.height * 515) / 540);
  await page.waitForTimeout(200);
  await shot(page, testInfo.outputPath("quest16-tooltip.png"));
});

test("quest 16: a line shoved diagonally goes into slot 1, and 1.5 s on the pad reset it", async ({
  page,
}, testInfo) => {
  await openSite(page, "html");
  const [first] = await page.evaluate<Piece[]>(`${SITE}.pieces.map((p) => ({ ...p }))`);
  const at = `${SITE}.pieces[0]`;
  await page.evaluate(`void ${HAKUI}.setPosition(${first.x - BODY - 2}, ${first.y + LINE_H / 2 - 4})`);
  await page.keyboard.down("KeyD");
  await page.keyboard.down("KeyS");
  await page.waitForFunction(`${at}.x > ${first.x + 30} && ${at}.y > ${first.y + 30}`);
  await page.keyboard.up("KeyS");
  await page.waitForFunction(`${at}.slot === 0 && ${at}.y === ${SITE}.slotY(0)`);
  await page.keyboard.up("KeyD");
  // Watched from inside the page: on a busy machine a second call arrives after the reset.
  await page.evaluate(`new Promise((seen) => { ${HAKUI}.setPosition(${SITE}.x + 34, ${SITE}.y + 22);
    const look = () => ${SITE}.resetting > 0.5 ? seen() : requestAnimationFrame(look); look(); })`);
  await shot(page, testInfo.outputPath("quest16-reset.png"));
  await page.waitForFunction(`${SITE}.filled === 0 && ${SITE}.state === "open"`);
  expect(await page.evaluate(`[${at}.x, ${at}.y]`)).toEqual([first.x, first.y]);
});

test("quest 16: a decoy that compiles fails the test, and the lines fly back", async ({ page }) => {
  test.setTimeout(90_000);
  await openSite(page, "html");
  await page.evaluate(`${RUN}.upgrades.inference = 5`);
  await build(page, [0, 3, 2]);
  expect(await page.evaluate(`${SITE}.error`)).toBe("TEST FAILED: WRONG RESULT");
  await page.waitForFunction(`${SITE}.state === "open"`);
  expect(await page.evaluate(`${SITE}.filled`)).toBe(0);
});

test("quest 16: a wrong order does not compile and throws the lines back", async ({ page }, testInfo) => {
  test.setTimeout(90_000);
  await openSite(page, "html");
  await page.evaluate(`${RUN}.upgrades.inference = 5`);
  await build(page, [0, 2, 1]);
  expect(await page.evaluate(`${SITE}.state`)).toBe("failed");
  await page.waitForTimeout(200);
  await shot(page, testInfo.outputPath("quest16-failed.png"));
  await page.waitForFunction(`${SITE}.state === "open"`);
  expect(
    await page.evaluate(`${SITE}.pieces.every((p) => p.slot < 0 && p.x === p.homeX && p.y === p.homeY)`),
  ).toBe(true);
  expect(await page.evaluate("window.game.state")).toBe("running");
  expect((await numbers(page)).owned).toBe(0);
});

test("quest 16: leaving the artifact changes nothing", async ({ page }) => {
  await openSite(page, "diagram");
  const before = await numbers(page);
  await page.evaluate(`${SITE}.state = "built"`);
  await page.waitForFunction(`window.game.state === "artifact"`);
  await page.keyboard.press("Digit2");
  await page.waitForFunction(`window.game.state === "running"`);
  expect(await numbers(page)).toEqual(before);
});
