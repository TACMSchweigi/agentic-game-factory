// What the merged skills' browser tests share: a run with only that skill, enemies that stand still, one shot at a time.
import { expect, type Page } from "@playwright/test";
import { contextAt, type SkillId, SKILLS } from "./domain/skills";
import { openRun } from "./title.pilot";

export const SCENE = "window.game.run";
export const RUN = `${SCENE}.run`;
const HELD = `${SCENE}.skills.timers`;
const HOLD = 1e9;

/** Starts a run whose Hakui survives everything and never levels up. */
async function start(page: Page) {
  await openRun(page);
  await page.evaluate(`${RUN}.hp = ${RUN}.maxHp = 1e9; ${RUN}.collect = () => false`);
}

/** Starts a run with only skill `id`, at `rank` and held; `window.hits` lists the run time of each enemy's hits. */
export async function openWith(page: Page, id: SkillId, rank = 1) {
  await start(page);
  await page.evaluate(`(() => { const r = ${RUN}, e = ${SCENE}.enemies, damage = e.damage.bind(e);
    r.ranks.grep = 0; r.ranks.${id} = ${rank}; ${HELD}.${id} = ${HOLD};
    window.hits = {};
    e.damage = (i, ...rest) => { (window.hits[i] ??= []).push(r.ms); return damage(i, ...rest); }; })()`);
}

/** Spawns CheckedExceptions with `hp` that stand still at each dx, dy from Hakui; their pool indices. */
export const place = (page: Page, at: [number, number][], hp = 1e6) =>
  page.evaluate<number[]>(`${JSON.stringify(at)}.map(([dx, dy]) => { const e = ${SCENE}.enemies;
    const i = e.spawn("checked", window.game.player.x + dx, window.game.player.y + dy);
    e.pace[i] = 0; e.hp[i] = ${hp}; return i; })`);

/** Fires skill `id` once, after a world update has put the new enemies into `enemies.points`, and lets it land. */
export async function fireOnce(page: Page, id: SkillId) {
  const ms = await page.evaluate<number>(`${RUN}.ms`);
  await page.waitForFunction(`${RUN}.ms > ${ms}`);
  await page.evaluate(`window.hits = {}; ${HELD}.${id} = 0`);
  await page.waitForFunction(`${HELD}.${id} > 0 && ${HELD}.${id} < ${HOLD}`);
  const fired = await page.evaluate<number>(`${HELD}.${id} = ${HOLD}; ${RUN}.ms`);
  await page.waitForFunction(`${RUN}.ms > ${fired + 1200}`);
  return page.evaluate<Record<number, number[]>>("window.hits");
}

/**
 * Takes `pair` at rank 5, picks `other` at a level-up, merges the two into `into` on /compact and sees `into` deal
 * damage.
 */
export async function merge(page: Page, pair: [SkillId, SkillId], into: SkillId, other: SkillId) {
  await start(page);
  await page.evaluate(`(() => { const r = ${RUN}; r.ranks.grep = 0; r.ranks.${pair[0]} = r.ranks.${pair[1]} = 5;
    r.offer = () => { r.choices.length = 0; r.choices.push("${other}", "uptime", "tier"); return r.choices; };
    r.pending = 1; ${SCENE}.picks.offer(); })()`);
  await page.waitForFunction(`window.game.state === "levelup"`);
  expect(await page.evaluate(`${RUN}.context`)).toBe(contextAt(pair[0], 5) + contextAt(pair[1], 5));

  await page.keyboard.press("Digit1");
  await page.waitForFunction(`window.game.state === "compact"`);
  const shown = (text: string) =>
    page.evaluate<number>(`${SCENE}.children.list.filter((o) => o.visible && o.text === "${text}").length`);
  expect(await shown(`MERGE ${pair.map((id) => SKILLS[id].name).join(" + ")}`)).toBe(1);
  await page.keyboard.press("Digit1");
  await expect.poll(() => shown("SUMMARY")).toBe(1);
  await page.keyboard.press("Digit1");
  await page.waitForFunction(`window.game.state === "running"`);
  const ranks = await page.evaluate<Record<SkillId, number>>(`${RUN}.ranks`);
  expect(Object.entries(ranks).filter(([, rank]) => rank)).toEqual(
    expect.arrayContaining([
      [into, 1],
      [other, 1],
    ]),
  );
  expect(pair.map((id) => ranks[id])).toEqual([0, 0]);
  expect(await page.evaluate(`${RUN}.context`)).toBe(contextAt(into, 1) + contextAt(other, 1));

  const icons = `${SCENE}.children.list.filter((o) => o.visible && /^icon-/.test(o.texture?.key)).map((o) => o.texture.key).sort()`;
  await expect.poll(() => page.evaluate(icons)).toEqual([`icon-${into}`, `icon-${other}`].sort());
  await page.evaluate(`${SCENE}.enemies.spawn("npe", window.game.player.x + 60, window.game.player.y)`);
  await page.waitForFunction(`${RUN}.dealt.${into} > 0`);
}
