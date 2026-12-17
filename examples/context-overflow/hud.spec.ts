import { expect, type Page, test } from "@playwright/test";

test.describe.configure({ mode: "parallel" });

const SCENE = "window.game.run";
const RUN = `${SCENE}.run`;

async function open(page: Page) {
  await page.goto("/examples/context-overflow/");
  await page.waitForFunction(`${RUN} && window.game.state === "running"`);
  await page.evaluate(`${RUN}.hp = ${RUN}.maxHp = 1e9`);
}

/** The visible texts on screen with this exact text, and their colours. */
const texts = (page: Page, text: string) =>
  page.evaluate<string[]>(
    `${SCENE}.children.list.filter((o) => o.visible && o.type === "Text" && o.text === ${JSON.stringify(text)})
      .map((o) => o.style.color)`,
  );

/** Moves the mouse to x, y on the 960x540 UI grid. */
async function hover(page: Page, x: number, y: number) {
  const box = (await page.locator("canvas").boundingBox())!;
  await page.mouse.move(box.x + (x * box.width) / 960, box.y + (y * box.height) / 540);
}

test("a level-up card shows the value before in red, after in green, and an unchanged one plainly", async ({
  page,
}) => {
  await open(page);
  await page.evaluate(`(() => { const r = ${RUN};
    r.offer = () => { r.choices.length = 0; r.choices.push("grep", "uptime", "edit"); return r.choices; };
    r.pending = 1; ${SCENE}.picks.offer(); })()`);
  await page.waitForFunction(`window.game.state === "levelup"`);
  // Grep rank 1 > 2: damage 10 > 13 changes, its 0.9 s rate limit does not.
  expect(await texts(page, "10 >")).toEqual(["#e05555"]);
  expect(await texts(page, "13")).toEqual(["#6aab73"]);
  expect(await texts(page, "0.9S >")).toEqual(["#bcbec4"]);
  // Context is a cost, neither a gain nor a loss: before and after in the context bar's blue.
  expect(await texts(page, "8K >")).toEqual(["#5382a1"]);
  expect(await texts(page, "16K")).toEqual(["#5382a1"]);
  // A new skill has no value before: Edit's "-" stays plain, its rank 1 damage is green.
  expect(await texts(page, "14")).toEqual(["#6aab73"]);
  expect(await texts(page, "- >")).toEqual(["#bcbec4", "#bcbec4", "#bcbec4", "#bcbec4"]);
});

test("owned upgrades show in the bottom-left corner with their count", async ({ page }) => {
  await open(page);
  await page.evaluate(`${RUN}.upgrades.retrieval = 2`);
  await page.waitForFunction(
    `${SCENE}.children.list.some((o) => o.visible && o.texture?.key === "icon-retrieval")`,
  );
  expect(await texts(page, "x2")).toHaveLength(1);
  expect(
    await page.evaluate(
      `${SCENE}.children.list.some((o) => o.visible && o.texture?.key === "icon-inference")`,
    ),
  ).toBe(false);
});

test("on the pause screen, hovering a skill or an upgrade shows its tooltip", async ({ page }) => {
  await open(page);
  await page.evaluate(`${RUN}.upgrades.tier = 1`);
  await page.keyboard.press("Escape");
  await page.waitForFunction(`window.game.state === "paused"`);
  // Grep, the only skill, sits in the middle of the bottom row; Higher tier in the bottom-left corner.
  await hover(page, 480, 510);
  await page.waitForFunction(`${SCENE}.children.list.some((o) => o.visible && o.text === "GREP  RANK 1/5")`);
  // Its current values, Higher tier's -10% included: 900 ms * 0.9.
  await page.waitForFunction(
    `${SCENE}.children.list.some((o) => o.visible && o.text?.includes("RATE LIMIT  0.8S"))`,
  );
  await hover(page, 30, 515);
  await page.waitForFunction(`${SCENE}.children.list.some((o) => o.visible && o.text === "HIGHER TIER  X1")`);
  await hover(page, 480, 270);
  await page.waitForFunction(
    `!${SCENE}.children.list.some((o) => o.visible && o.text === "HIGHER TIER  X1")`,
  );
});

test("on the pause screen, hovering the context bar explains context and lists the summaries", async ({
  page,
}) => {
  await open(page);
  await page.evaluate(`${RUN}.summaries.damage = 2; ${RUN}.summaries.projectile = 1`);
  await page.keyboard.press("Escape");
  await page.waitForFunction(`window.game.state === "paused"`);
  // The context row sits under the HP row in the top-left corner.
  await hover(page, 60, 27);
  await page.waitForFunction(
    `${SCENE}.children.list.some((o) => o.visible && o.text === "CONTEXT  8K/100K")`,
  );
  // Two DAMAGE summaries: 8% and 90% of it.
  await page.waitForFunction(
    `${SCENE}.children.list.some((o) => o.visible && o.text?.includes("DAMAGE      +15%"))`,
  );
  await page.waitForFunction(
    `${SCENE}.children.list.some((o) => o.visible && o.text?.includes("+1 PROJECTILE, DAMAGE -15%"))`,
  );
});
