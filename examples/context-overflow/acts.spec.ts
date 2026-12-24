// What the exceptions show when they act. A picture's number is twice its pose plus its frame (design/art/acts.ts).
import { expect, type Page, test } from "@playwright/test";
import { ENEMIES } from "./domain/enemies";
import { quiet, SCENE } from "./quiet.pilot";

test.describe.configure({ mode: "parallel" });

type Watch = { kind: string; distance: number; ms: number; part: string; setup?: string };

/** The poses a `kind` at `distance` px shows in `ms`, sorted by the word `part` gives (an expression on i, e, p, s). */
async function poses(page: Page, { kind, distance, ms, part, setup = "" }: Watch) {
  await quiet(page);
  return page.evaluate<Record<string, number[]>>(`(async () => {
    const s = ${SCENE}, e = s.enemies, p = window.game.player, i = e.spawn("${kind}", p.x + ${distance}, p.y);
    ${setup}
    const seen = {}, end = s.run.ms + ${ms};
    while (s.run.ms < end) { await tick(); const pose = frameOf(i) >> 1; ((seen[${part}] ??= new Set()).add(pose)); }
    return Object.fromEntries(Object.entries(seen).map(([k, v]) => [k, [...v].sort()])); })()`);
}

const DISTANCE = "Math.hypot(e.sprites[i].x - p.x, e.sprites[i].y - p.y)";

test("quest 32: a NullPointerException opens its mouth near Hakui, and only there", async ({ page }) => {
  const seen = await poses(page, {
    kind: "npe",
    distance: 90,
    ms: 1300,
    part: `${DISTANCE} <= ${ENEMIES.npe.bites} ? "near" : "far"`,
  });
  // The picture is picked by the distance before the frame's step, so the first near frame may still show the walk.
  expect(seen.far).toEqual([0]);
  expect(seen.near).toContain(1);
  expect(await poses(page, { kind: "npe", distance: 20, ms: 300, part: `"near"` })).toEqual({ near: [1] });
});

test("quest 32: a RuntimeException folds its wings, dives straight past a sidestep and flies on", async ({
  page,
}) => {
  await quiet(page);
  const { shown, miss, turned, level } = await page.evaluate<{
    shown: number[];
    miss: number;
    turned: number;
    level: number;
  }>(`(async () => {
    const s = ${SCENE}, e = s.enemies, p = window.game.player, i = e.spawn("runtime", p.x + 60, p.y + 60);
    const shown = [], start = s.run.ms; let miss = 1e9, turned = 0;
    while (s.run.ms < start + 2500 && !(shown.length > 2 && shown.at(-1) === 0)) {
      await tick();
      const pose = frameOf(i) >> 1;
      if (pose !== shown.at(-1)) shown.push(pose);
      if (pose === 1) s.hakui.move(1, 0, 2, s.run.ms, 0);
      if (pose === 2) { miss = Math.min(miss, ${DISTANCE}); turned = e.sprites[i].rotation; }
    }
    return { shown, miss, turned, level: e.sprites[i].rotation }; })()`);
  expect(shown).toEqual([0, 1, 2, 0]);
  expect(miss).toBeGreaterThan(9);
  // Up and to the left, where Hakui stood.
  expect(turned).toBeCloseTo((-3 * Math.PI) / 4, 1);
  expect(level).toBe(0);
});

test("quest 32: a CheckedException rams with its shield on the hit that stuns, and only then", async ({
  page,
}) => {
  const seen = await poses(page, {
    kind: "checked",
    distance: 40,
    ms: 2600,
    part: `s.run.stunnedUntil < 0 ? "before" : hit() < 250 ? "stun" : hit() > 350 ? "after" : "edge"`,
    setup: `const hit = () => s.run.ms - s.run.stunnedUntil + 650;`,
  });
  expect(seen.before).toEqual([0]);
  expect(seen.stun).toContain(2);
  expect(seen.after).toEqual([0]);
});

test("quest 32: a factory's mouth opens as it spits its exceptions outwards", async ({ page }) => {
  await quiet(page);
  const { before, spit, after, near, far } = await page.evaluate<{
    before: number[];
    spit: number[];
    after: number[];
    near: number;
    far: number;
  }>(`(async () => {
    const s = ${SCENE}, e = s.enemies, p = window.game.player, i = e.spawn("factory", p.x + 300, p.y);
    e.timer[i] = 1000;
    const seen = { before: new Set(), spit: new Set(), after: new Set() }, factory = e.sprites[i];
    const gap = () => { let least = 1e9; for (let k = 0; k < 400; k++) if (e.alive[k] && k !== i)
      least = Math.min(least, Math.hypot(e.sprites[k].x - factory.x, e.sprites[k].y - factory.y)); return least; };
    let hatched = 0, near = 0, far = 0; const end = s.run.ms + 1800;
    while (s.run.ms < end) { await tick();
      if (!hatched && gap() < 1e9) { hatched = s.run.ms; near = gap(); }
      const since = s.run.ms - hatched;
      seen[!hatched ? "before" : since > 320 ? "after" : "spit"].add(frameOf(i) >> 1);
      if (hatched && since < 180) far = gap(); }
    return { before: [...seen.before], spit: [...seen.spit], after: [...seen.after], near, far }; })()`);
  expect(before).toEqual([0, 1]);
  expect(spit).toContain(2);
  expect(after).toEqual([0]);
  expect(far).toBeGreaterThan(near + 8);
});

test("quest 32: an IndexOutOfBoundsException's eye turns red before a shot and it recoils after", async ({
  page,
}) => {
  const { every, glow } = ENEMIES.ioob.ranged!;
  const act = ENEMIES.ioob.act!;
  const part = `e.timer[i] < ${glow - 30} ? "red" : e.timer[i] > ${every - act + 30} ? "recoil" : e.timer[i] > ${glow + 30} && e.timer[i] < ${every - act - 30} ? "calm" : "edge"`;
  const seen = await poses(page, { kind: "ioob", distance: 150, ms: 1400, part, setup: "e.timer[i] = 700;" });
  expect(seen).toMatchObject({ red: [1], recoil: [2], calm: [0] });
});

test("quest 32: an IndexOutOfBoundsException out of range neither turns red nor recoils", async ({
  page,
}) => {
  const seen = await poses(page, {
    kind: "ioob",
    distance: 400,
    ms: 1000,
    part: `"all"`,
    setup: "e.timer[i] = 600;",
  });
  expect(seen).toEqual({ all: [0] });
});

test("quest 32: a ClassCastException flickers until it dodges, glitches as it teleports, then stays dark", async ({
  page,
}) => {
  const seen = await poses(page, {
    kind: "classcast",
    distance: 300,
    ms: 3200,
    part: `!e.dodge[i] ? (s.run.ms - at < 40 ? "edge" : s.run.ms - at < 150 ? "teleport" : s.run.ms - at > 250 ? "after" : "edge") : "before"`,
    setup: `let at = 0; const from = s.run.ms;
     (async () => { while (s.run.ms < from + 2000) await tick(); e.damage(i, 5); at = s.run.ms; })();`,
  });
  expect(seen).toMatchObject({ before: [0, 3], teleport: [2], after: [1] });
});

test("quest 32: a GC pause holds a folded RuntimeException and its dive", async ({ page }) => {
  await quiet(page);
  const { moved, poses: shown } = await page.evaluate<{ moved: number; poses: number[] }>(`(async () => {
    const s = ${SCENE}, e = s.enemies, p = window.game.player, i = e.spawn("runtime", p.x + 60, p.y);
    s.run.ms = 89_500; const seen = new Set();
    while (s.run.ms < 90_050) await tick();
    const { x, y } = e.sprites[i];
    while (s.run.ms < 91_300) { await tick(); seen.add(frameOf(i)); }
    return { moved: Math.hypot(e.sprites[i].x - x, e.sprites[i].y - y), poses: [...seen] }; })()`);
  expect(moved).toBe(0);
  expect(shown).toHaveLength(1);
  expect(shown[0] >> 1).toBe(2);
});

test("quest 32: every kind breaks into pixels where it dies, also in a GC pause; an elite does not", async ({
  page,
}) => {
  await quiet(page);
  const seen = await page.evaluate<Record<string, { frames: number[]; ms: number }>>(`(async () => {
    const s = ${SCENE}, e = s.enemies, p = window.game.player, out = {};
    s.run.ms = 90_100;
    for (const kind of ["npe", "runtime", "checked", "factory", "ioob", "classcast", "soe"]) {
      if (s.run.ms > 91_000) s.run.ms = 90_100;
      const i = e.spawn(kind, p.x + 200, p.y + 40); e.dodge[i] = 0;
      const start = s.run.ms, frames = new Set(); let ms = 0;
      if (kind === "soe") e.killInView(p.x, p.y, 480, 270); else e.damage(i, 1e6);
      while (s.run.ms < start + 400) {
        const live = e.deaths.sprites.filter((d) => d.visible);
        for (const d of live) if (d.texture.key === kind + "-death" && d.x === e.sprites[i].x) { frames.add(Number(d.frame.name)); ms = s.run.ms - start; }
        await tick();
      }
      out[kind] = { frames: [...frames], ms };
    }
    return out; })()`);
  const { soe, ...kinds } = seen;
  expect(soe.frames).toEqual([]);
  for (const [kind, { frames, ms }] of Object.entries(kinds)) {
    expect(frames, kind).toEqual([0, 1]);
    expect(ms, kind).toBeLessThan(300);
  }
});

test("quest 32: more deaths than the pool holds reuse the oldest", async ({ page }) => {
  await quiet(page);
  const shown = await page.evaluate<number[]>(`(async () => {
    const e = ${SCENE}.enemies, p = window.game.player;
    for (let n = 0; n < 200; n++) e.spawn("npe", p.x + 100, p.y);
    e.killInView(p.x, p.y, 480, 270);
    const count = () => e.deaths.sprites.filter((d) => d.visible).length, first = count(), start = ${SCENE}.run.ms;
    while (${SCENE}.run.ms < start + 400) await tick();
    return [first, e.deaths.sprites.length, count()]; })()`);
  expect(shown).toEqual([96, 96, 0]);
});

test("quest 32: a push throws a diving RuntimeException back", async ({ page }) => {
  await quiet(page);
  const [before, after] = await page.evaluate<number[]>(`(async () => {
    const s = ${SCENE}, e = s.enemies, p = window.game.player, i = e.spawn("runtime", p.x + 65, p.y);
    while (frameOf(i) >> 1 !== 2) await tick();
    const before = ${DISTANCE}, start = s.run.ms;
    e.knock(i, p.x, p.y, 240);
    while (s.run.ms < start + 60) await tick();
    return [before, ${DISTANCE}]; })()`);
  expect(after).toBeGreaterThan(before + 5);
});
