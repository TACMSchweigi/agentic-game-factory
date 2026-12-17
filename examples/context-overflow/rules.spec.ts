import { expect, type Page, test } from "@playwright/test";
import { RULE_IDS, type RuleId } from "./domain/rules";
import { SAVE_KEY } from "./systems/save";

test.describe.configure({ mode: "parallel" });

const SCENE = "window.game.run";
const RUN = `${SCENE}.run`;

/** Opens the game with `prs` merged PRs saved, crashes the first run at once and opens the rules screen. */
async function openRules(page: Page, prs: number) {
  await page.addInitScript(
    `localStorage.getItem("${SAVE_KEY}") ?? localStorage.setItem("${SAVE_KEY}", '{"prs":${prs}}')`,
  );
  await page.goto("/examples/context-overflow/");
  await page.waitForFunction(`${RUN} && window.game.state === "running"`);
  await page.evaluate(`(() => { const r = ${RUN}; r.invulnerableUntil = 0; r.hurt(r.hp); })()`);
  await page.waitForFunction(`window.game.state === "crashed"`);
  await page.keyboard.press("Enter");
  await page.waitForFunction(`window.game.state === "rules"`);
}

/** Moves the rules screen's cursor from the first row down to rule file `id`; Phaser takes the keys on its next frame. */
async function select(page: Page, id: RuleId) {
  for (let n = 0; n < RULE_IDS.indexOf(id); n++) await page.keyboard.press("ArrowDown");
  await page.waitForFunction(`${SCENE}.between.selected === "${id}"`);
}

test("quest 14: buying context.md opens the next session with a 120k context window", async ({ page }) => {
  await openRules(page, 40);
  await select(page, "context");
  await page.keyboard.press("Enter");
  await page.waitForFunction(`JSON.parse(localStorage.getItem("${SAVE_KEY}")).rules?.context === 1`);
  expect(await page.evaluate(`JSON.parse(localStorage.getItem("${SAVE_KEY}"))`)).toMatchObject({
    prs: 0,
    rules: { context: 1 },
  });
  await page.keyboard.press("KeyR");
  await page.waitForFunction(`window.game.state === "running"`);
  expect(await page.evaluate(`${RUN}.maxContext`)).toBe(120);
});

test("quest 14: critical.md's crit deals double damage", async ({ page }) => {
  await page.addInitScript(`localStorage.setItem("${SAVE_KEY}", '{"prs":0,"rules":{"critical":3}}')`);
  await page.goto("/examples/context-overflow/");
  await page.waitForFunction(`${RUN} && window.game.state === "running"`);
  expect(await page.evaluate(`${RUN}.critChance`)).toBeCloseTo(0.15);
  // Every roll a crit, no spawns but one NullPointerException in Grep's reach.
  await page.evaluate(`(() => { const s = ${SCENE}; s.run.random = () => 0; s.spawner.update = () => {};
    s.enemies.spawn("npe", s.hakui.x + 60, s.hakui.y); })()`);
  await page.waitForFunction(`${RUN}.dealt.grep > 0`);
  const [dealt, damage] = await page.evaluate<number[]>(`[${RUN}.dealt.grep, ${RUN}.damage("grep")]`);
  expect(dealt).toBe(2 * damage);
});

test("quest 14: a rule file costing more than the saved PRs stays unbought", async ({ page }) => {
  await openRules(page, 39);
  await select(page, "context");
  await page.keyboard.press("Enter");
  // Esc is taken after the Enter: back on the crash panel, the purchase had its chance.
  await page.keyboard.press("Escape");
  await page.waitForFunction(`window.game.state === "crashed"`);
  expect(await page.evaluate(`JSON.parse(localStorage.getItem("${SAVE_KEY}")).prs`)).toBe(39);
  await page.keyboard.press("KeyR");
  await page.waitForFunction(`window.game.state === "running"`);
  expect(await page.evaluate(`${RUN}.maxContext`)).toBe(100);
});
