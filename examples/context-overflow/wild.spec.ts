import { expect, type Page, test } from "@playwright/test";
import { NO_SKILLS } from "./domain/skills";
import { build, HAKUI, openSite, RUN, SCENE, shot, SITE } from "./site.pilot";
import { openRun } from "./title.pilot";

test.describe.configure({ mode: "parallel", timeout: 120_000 });

const SKILLS = `${SCENE}.skills`;

/** Opens the wild site with `owned` taken at the first one, a faster Hakui, and the next punishment rolled by `roll`. */
async function openWild(page: Page, { owned = "", next = "html", roll = 0 }) {
  await openSite(page, next, "wild");
  await page.evaluate(`(() => { const s = ${SCENE}; s.run.upgrades.inference = 5; s.builds.random = () => ${roll};
    if ("${owned}") s.run.artifacts.take("${owned}"); })()`);
}

const lines = (page: Page) => page.evaluate<number>(`${SITE}.puzzle.lines.length`);

/** Shoves every line in, in the right order, or with the first two swapped. */
async function buildAll(page: Page, right: boolean) {
  const order = Array.from({ length: await lines(page) }, (_, i) => i);
  await build(page, right ? order : [1, 0, ...order.slice(2)]);
}

const cards = (page: Page) => page.evaluate<number>(`${SCENE}.builds.panel.count`);
const factors = (page: Page) => page.evaluate<Record<string, number>>(`({ ...${RUN}.artifacts.factors })`);
const none = { damage: 1, area: 1, rate: 1, speed: 1, taken: 1, xp: 1 };
const near = (values: Record<string, number>) =>
  Object.fromEntries(
    Object.entries({ ...none, ...values }).map(([key, value]) => [key, expect.closeTo(value)]),
  );

/** A finished build's cards, without the shoving. */
async function finish(page: Page) {
  await page.evaluate(`${SITE}.state = "built"`);
  await page.waitForFunction(`window.game.state === "artifact"`);
}

test("quest 17: the wild site takes the unbuilt first one's place, once that is off-screen", async ({
  page,
}) => {
  await openSite(page, "react");
  await page.evaluate(`(() => { const s = ${SCENE}, { x, y, kind } = s.site;
    ${HAKUI}.setPosition(x + kind.w / 2, y + 60); s.run.ms = s.builds.wild.openAt; })()`);
  await page.waitForTimeout(500);
  expect(await page.evaluate(`${SITE}.kind.name`), "in view it stays").toBe("mild");
  await page.evaluate(`${HAKUI}.x += 2000`);
  await page.waitForFunction(`${SITE}.kind.name === "wild" && ${SITE}.state === "open"`);
  const [dx, dy] = await page.evaluate<number[]>(
    `(() => { const { x, y, kind } = ${SITE}; return [Math.abs(x + kind.w / 2 - ${HAKUI}.x) - kind.w / 2,
      Math.abs(y + kind.h / 2 - ${HAKUI}.y) - kind.h / 2]; })()`,
  );
  expect(dx >= 480 || dy >= 270, `${dx}, ${dy} lies outside the view`).toBe(true);
});

test("quest 17: building it takes the owned artifact to its wild values", async ({ page }, testInfo) => {
  await openWild(page, { owned: "react" });
  expect(await factors(page)).toEqual(near({ rate: 0.75, speed: 0.85 }));
  await page.evaluate(`void ${HAKUI}.setPosition(${SITE}.x + 420, ${SITE}.y + 160)`);
  await page.waitForTimeout(200);
  await shot(page, testInfo.outputPath("quest17-site.png"));
  await page.evaluate(`${HAKUI}.y += 100`);
  await page.waitForTimeout(200);
  await shot(page, testInfo.outputPath("quest17-below.png"));
  const below = await page.evaluate<number>(`${SCENE}.builds.view.word.y - ${HAKUI}.y`);
  expect(below, "the words stand below Hakui and above the HUD's bottom row").toBeGreaterThan(0);
  expect(below).toBeLessThan(200);
  await buildAll(page, true);
  expect(await page.evaluate(`${SITE}.state`)).toBe("built");
  await page.waitForFunction(`window.game.state === "artifact"`);
  await page.waitForTimeout(100);
  expect(await cards(page)).toBe(3);
  await shot(page, testInfo.outputPath("quest17-cards.png"));
  await page.keyboard.press("Digit1");
  await page.waitForFunction(`window.game.state === "running"`);
  expect(await factors(page)).toEqual(near({ rate: 0.6, speed: 0.7 }));
  expect(await page.evaluate(`${RUN}.artifacts.owned`)).toEqual(["react"]);
});

test("quest 17: the second card adds another artifact at its mild values", async ({ page }, testInfo) => {
  await openWild(page, { owned: "react", next: "html" });
  await finish(page);
  await page.keyboard.press("Digit2");
  await page.waitForFunction(`window.game.state === "running"`);
  expect(await factors(page)).toEqual(near({ rate: 0.75, speed: 0.85, area: 1.4, taken: 1.5 }));
  await page.evaluate(`${RUN}.artifacts.take("react")`);
  await page.waitForTimeout(100);
  await page.keyboard.press("Escape");
  const box = (await page.locator("canvas").boundingBox())!;
  await page.mouse.move(box.x + (box.width * 935) / 960, box.y + (box.height * 515) / 540);
  await page.waitForTimeout(200);
  await shot(page, testInfo.outputPath("quest17-hud.png"));
});

test("quest 17: the last card leaves both, and without an artifact only a mild one is offered", async ({
  page,
}) => {
  await openWild(page, { owned: "react" });
  await finish(page);
  await page.keyboard.press("Digit3");
  await page.waitForFunction(`window.game.state === "running"`);
  expect(await factors(page)).toEqual(near({ rate: 0.75, speed: 0.85 }));
  await openWild(page, { next: "diagram" });
  await finish(page);
  expect(await cards(page)).toBe(2);
  await page.keyboard.press("Digit1");
  await page.waitForFunction(`window.game.state === "running"`);
  expect(await factors(page)).toEqual(near({ damage: 1.4, xp: 0.75 }));
});

test("quest 17: a failed build's log takes 15k context until a build succeeds", async ({
  page,
}, testInfo) => {
  test.setTimeout(180_000);
  await openWild(page, { roll: 0 });
  await page.evaluate(`${RUN}.ranks.bash = 1`);
  await buildAll(page, false);
  expect(await page.evaluate(`[${SITE}.state, ${RUN}.context]`)).toEqual(["failed", 30]);
  await page.waitForTimeout(100);
  await shot(page, testInfo.outputPath("quest17-log.png"));
  await page.waitForFunction(`${SITE}.state === "open"`);
  expect(await page.evaluate(`${RUN}.context`), "the log stands after the error").toBe(30);
  await buildAll(page, true);
  expect(await page.evaluate(`[${SITE}.state, ${RUN}.context]`)).toEqual(["built", 15]);
});

test("quest 17: each line in a wrong slot bursts out as 3 exceptions", async ({ page }, testInfo) => {
  await openWild(page, { roll: 0.5 });
  await buildAll(page, false);
  const kinds = await page.evaluate<string[]>(
    `${SCENE}.enemies.kinds.filter((_, i) => ${SCENE}.enemies.alive[i])`,
  );
  expect(kinds.sort((a, b) => a.localeCompare(b))).toEqual([
    "checked",
    "checked",
    "npe",
    "npe",
    "npe",
    "npe",
  ]);
  await page.waitForTimeout(100);
  await shot(page, testInfo.outputPath("quest17-burst.png"));
});

test("quest 17: a drone picked after a blocked pipeline works at once", async ({ page }) => {
  await openRun(page);
  await page.evaluate(
    `(() => { const s = ${SCENE}; s.run.hp = 1e9; s.run.collect = () => false; s.skills.block(3000); })()`,
  );
  await page.waitForFunction(`${SKILLS}.blocked === 0`);
  await page.evaluate(`${RUN}.ranks.subagent = 1`);
  await page.waitForFunction(`${SKILLS}.subagent.sprites[0].visible`);
  expect(await page.evaluate<number>(`${SKILLS}.subagent.sprites[0].alpha`)).toBe(1);
});

test("quest 17: a blocked pipeline stops every skill for 3 s", async ({ page }, testInfo) => {
  await openWild(page, { roll: 0.9 });
  await page.evaluate(`Object.assign(${RUN}.ranks, { grep: 1, edit: 1, bash: 1, subagent: 1 })`);
  await buildAll(page, false);
  // Watched from inside the page: the damage dealt while the block stands (in the frame it ends every skill fires), and
  // how long it stood.
  const watched = page.evaluate<{ dealt: number; ms: number }>(`new Promise((done) => {
    const s = ${SCENE}, { run, enemies, skills } = s;
    const dealt = () => Object.values(run.dealt).reduce((a, b) => a + b);
    let last = 0; const before = dealt(), from = run.ms - (3000 - skills.blocked);
    // Toward the three below: Edit swipes only where Hakui faces, and they never come round to its back.
    s.target.faceX = 1; s.target.faceY = 0;
    for (const at of [20, 30, 40]) enemies.hp[enemies.spawn("checked", ${HAKUI}.x + at, ${HAKUI}.y)] = 1e9;
    const look = () => {
      if (skills.blocked <= 0) return done({ dealt: last, ms: run.ms - from });
      last = dealt() - before;
      requestAnimationFrame(look);
    };
    look(); })`);
  await page.waitForTimeout(500);
  expect(await page.evaluate(`${SKILLS}.cooldownLeft`)).toEqual({
    ...NO_SKILLS,
    grep: 1,
    edit: 1,
    bash: 1,
    subagent: 1,
  });
  await shot(page, testInfo.outputPath("quest17-block.png"));
  const { dealt, ms } = await watched;
  expect(dealt).toBe(0);
  expect(Math.abs(ms - 3000)).toBeLessThan(120);
  await page.waitForFunction(`["grep", "edit", "bash", "subagent"].every((id) => ${RUN}.dealt[id] > 0)`);
});
