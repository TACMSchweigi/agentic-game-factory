import { expect, type Page, test } from "@playwright/test";

test.describe.configure({ mode: "parallel" });

const SCENE = "window.game.run";
const RUN = `${SCENE}.run`;
const HAKUI = "window.game.player";

type Block = { x: number; y: number; w: number; h: number };

/**
 * A quiet run (Hakui cannot die, no skill fires, no one spawns) with Hakui `gap` px left of a block of code, level
 * with its middle; that block.
 */
async function besideBlock(page: Page, gap: number) {
  await page.goto("/examples/context-overflow/");
  await page.waitForFunction(`${RUN} && window.game.state === "running"`);
  return page.evaluate<Block>(`(() => { const s = ${SCENE}, r = s.run; r.hp = r.maxHp = 1e9; r.ranks.grep = 0;
    s.spawner.update = () => {}; s.enemies.alive.fill(0); s.enemies.sprites.forEach((e) => e.setVisible(false));
    let block; for (let x = 480; !block; x += 320) block = s.blocks.at(x, 100);
    ${HAKUI}.setPosition(block.x - ${gap}, block.y + block.h / 2);
    return { ...block }; })()`);
}

const hakui = (page: Page) => page.evaluate<{ x: number; y: number }>(`({ x: ${HAKUI}.x, y: ${HAKUI}.y })`);

test("quest 15: the autopilot walks into a block, stops at its edge, and finds its way around", async ({
  page,
}, testInfo) => {
  const block = await besideBlock(page, 40);
  const { y } = await hakui(page);
  await page.keyboard.down("KeyD");
  await page.waitForFunction(`${HAKUI}.x > ${block.x - 10}`);
  await page.waitForTimeout(700);
  const stopped = await hakui(page);
  expect(stopped.x, "stopped at the left edge").toBeLessThan(block.x);
  expect(stopped.x).toBeGreaterThan(block.x - 10);
  expect(stopped.y).toBe(y);
  await page.locator("canvas").screenshot({ path: testInfo.outputPath("quest15-blocks.png") });
  await page.keyboard.down("KeyW");
  await page.waitForFunction(`${HAKUI}.y < ${block.y - 8}`);
  await page.keyboard.up("KeyW");
  await page.waitForFunction(`${HAKUI}.x > ${block.x + block.w + 10}`);
  await page.keyboard.up("KeyD");
  expect((await hakui(page)).y, "passed along the top edge").toBeLessThan(block.y);
});

test("quest 15: a knockback does not throw Hakui into a block", async ({ page }) => {
  const block = await besideBlock(page, 12);
  const { y } = await hakui(page);
  await page.evaluate(`${SCENE}.hakui.knock(${HAKUI}.x - 10, ${HAKUI}.y, 270)`);
  await page.waitForFunction(`${HAKUI}.x > ${block.x - 10}`);
  await page.waitForTimeout(600);
  const { x, y: after } = await hakui(page);
  expect(x).toBeLessThan(block.x);
  expect(after).toBe(y);
});

test("quest 15: an exception behind a block walks around it to Hakui, never through it", async ({ page }) => {
  const block = await besideBlock(page, 10);
  await page.evaluate(`(() => { const e = ${SCENE}.enemies, b = ${JSON.stringify(block)};
    const i = e.spawn("npe", b.x + b.w + 10, b.y + b.h / 2); window.inside = 0;
    ${SCENE}.events.on("postupdate", () => { const { x, y } = e.sprites[i];
      if (${SCENE}.blocks.covers(x, y)) window.inside++; }); })()`);
  await page.waitForFunction(`${RUN}.hp < ${RUN}.maxHp`, undefined, { timeout: 15_000 });
  expect(await page.evaluate<number>("window.inside")).toBe(0);
});

test("quest 15: a ClassCastException never dodges into a block, which would push it onto Hakui", async ({
  page,
}) => {
  const block = await besideBlock(page, 8);
  // From the far side of the block, the spot 24 px from Hakui on its line lies inside the block.
  const gap = await page.evaluate<number>(`(() => { const s = ${SCENE}, e = s.enemies, p = ${HAKUI};
    [e.targetX, e.targetY] = [p.x, p.y];
    const i = e.spawn("classcast", ${block.x + block.w + 10}, p.y);
    e.damage(i, 5);
    if (s.blocks.covers(e.sprites[i].x, e.sprites[i].y)) return 0;
    s.blocks.push(e.sprites[i], 7);
    return Math.hypot(e.sprites[i].x - p.x, e.sprites[i].y - p.y); })()`);
  expect(gap).toBeGreaterThan(12);
});
