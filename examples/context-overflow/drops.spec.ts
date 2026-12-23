import { expect, type Page, test } from "@playwright/test";

// Each drop, put straight on Hakui, does what its name says; a RELEASE chest grants 1, 2 or 3 upgrades.

test.describe.configure({ mode: "parallel" });

const SCENE = "window.game.run";
const RUN = `${SCENE}.run`;
const DROP = (kind: string) => `${SCENE}.drops.drop("${kind}", window.game.player.x, window.game.player.y)`;

async function open(page: Page) {
  await page.goto("/examples/context-overflow/");
  await page.waitForFunction(`${RUN} && window.game.state === "running"`);
  // No skill fires and no token counts, so only the drop changes what the test reads.
  await page.evaluate(`${RUN}.ranks.grep = 0; ${RUN}.collect = () => false`);
}

const spawn = (dx: number, dy: number) =>
  `${SCENE}.enemies.spawn("npe", window.game.player.x + ${dx}, window.game.player.y + ${dy})`;

test("a RELEASE chest left far behind stays on the field, a HOTFIX goes", async ({ page }) => {
  await open(page);
  const alive = await page.evaluate<
    number[]
  >(`(() => { const d = ${SCENE}.drops, { x, y } = window.game.player;
    const chest = d.drop("release", x + 5000, y), hotfix = d.drop("hotfix", x - 5000, y);
    d.cull(x, y, 1000); return [d.alive[chest], d.alive[hotfix]]; })()`);
  expect(alive).toEqual([1, 0]);
});

test("HOTFIX heals Hakui", async ({ page }) => {
  await open(page);
  await page.evaluate(`${RUN}.hp = 10; ${DROP("hotfix")}`);
  await page.waitForFunction(`${RUN}.hp >= 10 + 0.2 * ${RUN}.maxHp - 1`);
});

test("GIT PULL collects every token on the field", async ({ page }) => {
  await open(page);
  await page.evaluate(`(() => { const t = ${SCENE}.tokens, { x, y } = window.game.player;
    t.drop(x + 400, y, 1); t.drop(x - 300, y + 200, 1); t.drop(x, y - 250, 1); })()`);
  await page.evaluate(DROP("pull"));
  await page.waitForFunction(`!${SCENE}.tokens.alive.some((a) => a)`, undefined, { timeout: 10_000 });
});

test("KILL -9 kills every enemy on screen and none off it", async ({ page }) => {
  await open(page);
  const [on, off] = await page.evaluate<[number[], number]>(
    `[[${spawn(100, 0)}, ${spawn(-200, 120)}, ${spawn(300, -200)}], ${spawn(700, 0)}]`,
  );
  await page.evaluate(DROP("kill"));
  await page.waitForFunction(`${JSON.stringify(on)}.every((i) => !${SCENE}.enemies.alive[i])`);
  expect(await page.evaluate(`${SCENE}.enemies.alive[${off}]`), "the enemy off screen lives").toBe(1);
});

for (const [name, roll, upgrades] of [
  ["PATCH", 0.1, 1],
  ["MINOR", 0.8, 2],
  ["MAJOR", 0.99, 3],
] as const)
  test(`a ${name} RELEASE chest grants ${upgrades} upgrade(s)`, async ({ page }) => {
    await open(page);
    const picks = `(Object.values(${RUN}.ranks).reduce((a, b) => a + b) +
      Object.values(${RUN}.upgrades).reduce((a, b) => a + b))`;
    const before = await page.evaluate<number>(picks);
    // The chest rolls its rarity from Math.random when it opens.
    await page.evaluate(`window.realRandom = Math.random; Math.random = () => ${roll}; ${DROP("release")}`);
    await page.waitForFunction(`window.game.state === "release"`);
    await page.evaluate(`Math.random = window.realRandom`);
    await page.waitForFunction(`${SCENE}.release.done`, undefined, { timeout: 10_000 });
    expect(await page.evaluate(picks)).toBe(before + upgrades);
    await page.keyboard.press("Enter");
    await page.waitForFunction(`window.game.state === "running"`);
  });

test("a level-up earned in the frame a chest opens waits until it closes", async ({ page }) => {
  await open(page);
  // Tokens count again: one token on Hakui fills the bar in the same frame as the chest.
  await page.evaluate(`delete ${RUN}.collect; ${RUN}.xp = ${RUN}.xpToNext - 1;
    ${SCENE}.tokens.drop(window.game.player.x, window.game.player.y, 5); ${DROP("release")}`);
  await page.waitForFunction(`window.game.state !== "running"`);
  expect(await page.evaluate("window.game.state")).toBe("release");
  await page.waitForFunction(`${SCENE}.release.done`, undefined, { timeout: 10_000 });
  await page.keyboard.press("Enter");
  await page.waitForFunction(`window.game.state === "levelup"`);
});

test("a chest picked up on the fatal hit stays shut", async ({ page }) => {
  await open(page);
  await page.evaluate(`${RUN}.hp = 1; ${spawn(0, 0)}; ${DROP("release")}`);
  await page.waitForFunction(`window.game.state === "crashed"`);
  expect(await page.evaluate(`${SCENE}.release.shown`)).toBe(false);
});

test("hovering a chest's landed reel shows that reward's tooltip", async ({ page }) => {
  await open(page);
  await page.evaluate(DROP("release"));
  await page.waitForFunction(`${SCENE}.release.done`, undefined, { timeout: 10_000 });
  const [x, y, title] = await page.evaluate<[number, number, string]>(`(() => {
    const p = ${SCENE}.release, id = p.ids[0], skills = ["grep", "edit", "bash", "subagent"];
    const name = { grep: "GREP", edit: "EDIT", bash: "BASH", subagent: "SUBAGENT", inference: "FASTER INFERENCE",
      retrieval: "LARGER RETRIEVAL", tier: "HIGHER TIER", uptime: "UPTIME" }[id];
    return [p.reels[0].icon.x, p.reels[0].icon.y, skills.includes(id) ? name + "  RANK" : name];
  })()`);
  const box = (await page.locator("canvas").boundingBox())!;
  await page.mouse.move(box.x + (x * box.width) / 960, box.y + (y * box.height) / 540);
  await page.waitForFunction(
    `${SCENE}.children.list.some((o) => o.visible && o.depth > 220 && o.text?.startsWith(${JSON.stringify(title)}))`,
  );
});
