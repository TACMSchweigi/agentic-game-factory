import { expect, type Page, test } from "@playwright/test";

// +1 PROJECTILE, the rare summary: each skill fires once more. A test holds the skill's rate limit (skills.timers) to
// place enemies first, then lets it fire once and counts the hits each enemy took.

test.describe.configure({ mode: "parallel" });

const SCENE = "window.game.run";
const RUN = `${SCENE}.run`;
const SKILLS = `${SCENE}.skills`;
const HOLD = 1e9;

type Kind = "npe" | "checked";

/** Starts a run with only `skill`, at rank 1 and held, and the summary taken. */
async function open(page: Page, skill: string) {
  await page.goto("/examples/context-overflow/");
  await page.waitForFunction(`${RUN} && window.game.state === "running"`);
  await page.evaluate(`(() => { const r = ${RUN}, e = ${SCENE}.enemies, damage = e.damage.bind(e);
    r.hp = r.maxHp = 1e9; r.collect = () => false;
    r.ranks.grep = 0; r.ranks.${skill} = 1; r.summaries.projectile = 1;
    ${SKILLS}.timers.${skill} = ${HOLD};
    window.hits = {};
    e.damage = (i, ...rest) => { window.hits[i] = (window.hits[i] ?? 0) + 1; return damage(i, ...rest); }; })()`);
}

/** Spawns enemies that stand still at each dx, dy from Hakui; their pool indices. */
const place = (page: Page, kind: Kind, ...at: [number, number][]) =>
  page.evaluate<number[]>(`${JSON.stringify(at)}.map(([dx, dy]) => {
    const i = ${SCENE}.enemies.spawn("${kind}", window.game.player.x + dx, window.game.player.y + dy);
    ${SCENE}.enemies.pace[i] = 0; return i; })`);

/** Lets `skill` fire once, after a world update has put the new enemies into `enemies.points`; the hits by index. */
async function fireOnce(page: Page, skill: string) {
  const ms = await page.evaluate<number>(`${RUN}.ms`);
  await page.waitForFunction(`${RUN}.ms > ${ms}`);
  await page.evaluate(`window.hits = {}; ${SKILLS}.timers.${skill} = 0`);
  await page.waitForFunction(`${SKILLS}.timers.${skill} > 0 && ${SKILLS}.timers.${skill} < ${HOLD}`);
  await page.evaluate(`${SKILLS}.timers.${skill} = ${HOLD}`);
  return page.evaluate<Record<number, number>>("window.hits");
}

test("Grep's second beam hits the next enemy, also one behind the first", async ({ page }) => {
  await open(page, "grep");
  // Rank 1 pierces one enemy, so a second beam that the tougher enemy in front stopped again would miss the other.
  const [front, behind] = await place(page, "checked", [40, 0], [80, 0]);
  expect(await fireOnce(page, "grep")).toEqual({ [front]: 1, [behind]: 1 });
});

test("Grep fires no second beam at a lone enemy", async ({ page }) => {
  await open(page, "grep");
  const [lone] = await place(page, "checked", [40, 0]);
  expect(await fireOnce(page, "grep")).toEqual({ [lone]: 1 });
});

test("Edit's second swipe hits an enemy behind Hakui", async ({ page }) => {
  await open(page, "edit");
  const [front, behind] = await place(page, "checked", [28, 0], [-28, 0]);
  expect(await fireOnce(page, "edit")).toEqual({ [front]: 1, [behind]: 1 });
});

test("Bash's second blast hits the next-densest cluster", async ({ page }) => {
  await open(page, "bash");
  const enemies = await place(page, "checked", [100, 0], [104, 0], [108, 0], [-100, 0], [-104, 0]);
  expect(await fireOnce(page, "bash")).toEqual(Object.fromEntries(enemies.map((i) => [i, 1])));
});

test("Bash blasts a lone cluster once", async ({ page }) => {
  await open(page, "bash");
  const enemies = await place(page, "checked", [100, 0], [104, 0]);
  expect(await fireOnce(page, "bash")).toEqual(Object.fromEntries(enemies.map((i) => [i, 1])));
});

test("Subagent gains a drone that hits", async ({ page }) => {
  await open(page, "subagent");
  const drones = `${SKILLS}.subagent.sprites.filter((s) => s.visible)`;
  await expect.poll(() => page.evaluate(`${drones}.length`)).toBe(2);
  // The first drone never gets to hit, so any hit is the second one's.
  await page.evaluate(`window.hits = {}; ${SKILLS}.subagent.timers[0] = ${HOLD}`);
  const [target] = await place(page, "checked", [30, 0]);
  await page.waitForFunction(`window.hits[${target}] > 0`);
});
