import { expect, test } from "@playwright/test";
import { quiet, SCENE } from "./quiet.pilot";

// The upgrades that ask for a way to move, in play; their numbers are in domain/stance.test.ts.

test.describe.configure({ mode: "parallel" });

const RUN = `${SCENE}.run`;

const shown = (key: string) => `${SCENE}.children.list.some((o) => o.visible && o.texture?.key === "${key}")`;

test("LONG THINK glows while Hakui stands and goes out with a step", async ({ page }) => {
  await quiet(page);
  await page.evaluate(`${RUN}.upgrades.think = 1`);
  await page.waitForFunction(shown("glow"));
  await page.keyboard.down("KeyD");
  await page.waitForFunction(`!(${shown("glow")}) && ${RUN}.stance.thought === 0`);
  await page.keyboard.up("KeyD");
  await page.waitForFunction(`${RUN}.stance.thought === 1`);
});

test("HOT PATH raises a hit's damage only while Hakui moves", async ({ page }) => {
  await quiet(page);
  await page.evaluate(`Object.assign(${RUN}.upgrades, { inference: 3, hotpath: 1 }); ${RUN}.ranks.edit = 1`);
  const more = `${RUN}.damage("edit") > ${RUN}.damageAt("edit", 1)`;
  expect(await page.evaluate(more)).toBe(false);
  await page.keyboard.down("KeyD");
  await page.waitForFunction(more);
  await page.keyboard.up("KeyD");
  await page.waitForFunction(`!(${more})`);
});

test("TRY/CATCH's shield breaks on a CheckedException's hit, which then neither hurts nor stuns", async ({
  page,
}) => {
  await quiet(page);
  await page.evaluate(`${RUN}.upgrades.trycatch = 1`);
  await page.waitForFunction(shown("shield"));
  // The enemy goes at once, or it would hit again after the caught hit's invulnerability.
  const [hp, stunned, shielded] = await page.evaluate<[number, boolean, boolean]>(`new Promise((resolve) => {
    const e = ${SCENE}.enemies, { x, y } = window.game.player, i = e.spawn("checked", x + 2, y);
    const look = () => {
      if (${RUN}.shielded) return requestAnimationFrame(look);
      e.damage(i, 1e3);
      resolve([${RUN}.hp / ${RUN}.maxHp, ${RUN}.stunned, ${RUN}.shielded]);
    };
    look(); })`);
  expect([hp, stunned, shielded]).toEqual([1, false, false]);
  // Its pieces fly off, then nothing is left until it is back.
  await page.waitForFunction(`!(${shown("shield")})`);
});
