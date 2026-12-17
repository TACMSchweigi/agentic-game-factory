import { expect, type Page, test } from "@playwright/test";

// /compact: a level-up card that would push context past 100k is marked; picking it halves a skill, takes 1 of 3
// summaries, then applies the card.

test.describe.configure({ mode: "parallel" });

const SCENE = "window.game.run";
const RUN = `${SCENE}.run`;

async function open(page: Page) {
  await page.goto("/examples/context-overflow/");
  await page.waitForFunction(`${RUN} && window.game.state === "running"`);
  await page.evaluate(`${RUN}.hp = ${RUN}.maxHp = 1e9; ${RUN}.collect = () => false; ${RUN}.seed(1)`);
}

/** Opens a level-up offering Bash, Uptime and Tier with Grep 5 and Edit 5 owned: 90k, so Bash's 15k overflows. */
async function overflowingOffer(page: Page) {
  await page.evaluate(`(() => { const r = ${RUN};
    Object.assign(r.ranks, { grep: 5, edit: 5 });
    r.offer = () => { r.choices.length = 0; r.choices.push("bash", "uptime", "tier"); return r.choices; };
    r.pending = 1; ${SCENE}.picks.offer(); })()`);
  await page.waitForFunction(`window.game.state === "levelup"`);
}

const shown = (page: Page, text: string) =>
  page.evaluate<number>(
    `${SCENE}.children.list.filter((o) => o.visible && o.type === "Text" && o.text === ${JSON.stringify(text)}).length`,
  );

async function press(page: Page, key: string, state: string) {
  await page.keyboard.press(key);
  await page.waitForFunction(`window.game.state === ${JSON.stringify(state)}`);
}

test("an overflowing pick compacts a skill, takes a summary, then applies the pick", async ({ page }) => {
  await open(page);
  await overflowingOffer(page);
  expect(await shown(page, "OVERFLOW"), "only Bash's card is marked").toBe(1);
  expect(await shown(page, "NEW"), "the mark leaves Bash's rank line").toBe(1);

  await press(page, "Digit1", "compact");
  await press(page, "Escape", "levelup");
  expect(await page.evaluate(`${RUN}.ranks.bash`), "stepping back changes nothing").toBe(0);

  await press(page, "Digit1", "compact");
  // Seeded only now that the world stands still: a shot fired in rot before this would have used up rolls.
  await page.evaluate(`${RUN}.seed(1)`);
  // The merge, then the owned skills taking most context first: Edit 50k, then Grep 40k; Bash, picked NEW, is not
  // owned yet.
  expect(await page.evaluate(`${RUN}.compactable`)).toEqual(["sed", "edit", "grep"]);
  await screen(page, "Digit2", "SUMMARY");
  const offered = await page.evaluate<string[]>(`[...${RUN}.summaryChoices]`);
  await screen(page, "Escape", "/COMPACT");
  await screen(page, "Escape", "LEVEL UP");
  await screen(page, "Digit1", "/COMPACT");
  await screen(page, "Digit2", "SUMMARY");
  expect(await page.evaluate(`${RUN}.summaryChoices`), "stepping back never re-rolls the summaries").toEqual(
    offered,
  );
  const damage = await page.evaluate<number>(`${RUN}.summaryChoices.indexOf("damage")`);
  expect(damage, "seed 1 offers DAMAGE").toBeGreaterThanOrEqual(0);

  await press(page, `Digit${damage + 1}`, "running");
  expect(await page.evaluate(`${RUN}.ranks`)).toEqual({ grep: 5, edit: 2, sed: 0, bash: 1, subagent: 0 });
  expect(await page.evaluate(`${RUN}.context`)).toBe(40 + 20 + 15);
  expect(await page.evaluate(`${RUN}.damageMultiplier`)).toBeCloseTo(1.08);
});

test("a pick that still overflows after one compaction compacts again", async ({ page }) => {
  await open(page);
  await overflowingOffer(page);
  // 100k: Grep 1 (8k), Edit 5 (50k), Bash 2 (30k), Subagent 1 (12k); Bash 2 > 3 needs 15k more.
  await page.evaluate(`Object.assign(${RUN}.ranks, { grep: 1, edit: 5, bash: 2, subagent: 1 })`);
  expect(await page.evaluate(`${RUN}.context`)).toBe(100);
  await press(page, "Digit1", "compact");
  expect(await page.evaluate(`${RUN}.compactable`)).toEqual(["edit", "bash", "subagent"]);
  await compact(page, 3);
  // Subagent 1 > 0 frees 12k: 88 + 15 = 103 still overflows, so /compact comes back.
  expect(await page.evaluate(`window.game.state`)).toBe("compact");
  expect(await page.evaluate(`${RUN}.compactable`)).toEqual(["edit", "bash", "grep"]);
  await compact(page, 3);
  // Grep 1 > 0 frees 8k: 80 + 15 = 95 fits.
  await page.waitForFunction(`window.game.state === "running"`);
  expect(await page.evaluate(`${RUN}.ranks`)).toEqual({ grep: 0, edit: 5, sed: 0, bash: 3, subagent: 0 });
  expect(await page.evaluate(`Object.values(${RUN}.summaries).reduce((a, b) => a + b)`)).toBe(2);
});

test("/compact counts the pick: Grep picked from 4 to 5 shows RANK 5 > 2 and ends at 2", async ({ page }) => {
  await open(page);
  // 96k: Grep 4 (32k), Edit 4 (40k), Subagent 2 (24k); Grep 4 > 5 needs 8k more.
  await page.evaluate(`(() => { const r = ${RUN}; Object.assign(r.ranks, { grep: 4, edit: 4, subagent: 2 });
    r.offer = () => { r.choices.length = 0; r.choices.push("grep", "uptime", "tier"); return r.choices; };
    r.pending = 1; ${SCENE}.picks.offer(); })()`);
  await page.waitForFunction(`window.game.state === "levelup"`);
  await press(page, "Digit1", "compact");
  expect(await shown(page, "RANK 5 > 2")).toBe(1);
  // Grep counted at 5 (40k) ties Edit 4 and comes first.
  await compact(page, 1);
  await page.waitForFunction(`window.game.state === "running"`);
  expect(await page.evaluate(`${RUN}.ranks`)).toEqual({ grep: 2, edit: 4, sed: 0, bash: 0, subagent: 2 });
  expect(await page.evaluate(`${RUN}.pending`)).toBe(0);
});

/** Halves the skill on card `card` and takes the first summary offered. */
async function compact(page: Page, card: number) {
  await screen(page, `Digit${card}`, "SUMMARY");
  await page.keyboard.press("Digit1");
  await page.waitForFunction(`${RUN}.summaryChoices.length === 0`);
}

/** Presses `key` and waits for the panel's title to read `title`. */
async function screen(page: Page, key: string, title: string) {
  await page.keyboard.press(key);
  await expect.poll(() => shown(page, title)).toBe(1);
}
