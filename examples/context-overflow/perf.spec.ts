import { expect, type Page, test } from "@playwright/test";
import { ENEMIES } from "./domain/enemies";

// Frame-time probe, after tests/perf.spec.ts: a busy run (400 exceptions on screen, every skill at rank 5) for 600
// frames; prints the WebGL renderer, the median and 95th percentile wall-clock gap between frames, and Phaser's own
// work per frame (prestep to postrender: the JavaScript side only, not the GPU's drawing after it). Without a GPU
// headless Chrome renders on SwiftShader, whose numbers compare only with each other.

const SCENE = "window.game.run";
const RUN = `${SCENE}.run`;

/** Wall-clock frame gaps and Phaser's work per frame over `frames` frames, in ms. */
const probe = (page: Page, frames: number) =>
  page.evaluate(
    (frames) =>
      new Promise<{ renderer: string; gaps: number[]; work: number[] }>((resolve) => {
        const gl = document.createElement("canvas").getContext("webgl")!;
        const info = gl.getExtension("WEBGL_debug_renderer_info");
        const renderer = info ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)) : "unknown";
        const work: number[] = [];
        let begin = 0;
        const step = () => (begin = performance.now());
        const render = () => work.push(performance.now() - begin);
        window.game.events.on("prestep", step);
        window.game.events.on("postrender", render);
        const gaps: number[] = [];
        let last = performance.now();
        const tick = () => {
          const now = performance.now();
          gaps.push(now - last);
          last = now;
          if (gaps.length < frames + 10) return requestAnimationFrame(tick);
          window.game.events.off("prestep", step);
          window.game.events.off("postrender", render);
          resolve({ renderer, gaps: gaps.slice(10), work: work.slice(10) });
        };
        requestAnimationFrame(tick);
      }),
    frames,
  );

const percentile = (values: number[], p: number) =>
  [...values].sort((a, b) => a - b)[Math.floor(values.length * p)];

/**
 * Opens a busy run: a full pool of 400 tough exceptions around Hakui in the mix of minute 5 (1 in 20 a factory, 2 a
 * RuntimeException, 4 a CheckedException, 1 an IndexOutOfBoundsException, 1 a ClassCastException, the rest NPEs), 9 of
 * them elites, a whole StackOverflowError family and an OutOfMemoryError, and every skill at rank 5, its specials
 * included, at the run time from which volleys fly.
 */
async function busy(page: Page) {
  await page.goto("/examples/context-overflow/");
  await page.waitForFunction(`${RUN} && window.game.state === "running"`);
  await page.evaluate(`(() => { const r = ${RUN}; r.ms = ${ENEMIES.ioob.ranged!.volley! * 1000}; r.hp = r.maxHp = 1e9; r.collect = () => false;
    for (const id of ["grep", "edit", "sed", "bash", "subagent"]) r.ranks[id] = 5;
    const e = ${SCENE}.enemies, { x, y } = window.game.player;
    for (let i = 0; i < 400; i++) { const a = Math.random() * Math.PI * 2, d = 60 + Math.random() * 200, n = i % 20;
      const kind = i < 8 ? "soe" : i === 8 ? "oom" : n === 0 ? "factory" : n < 3 ? "runtime" : n < 7 ? "checked" : n === 7 ? "ioob" : n === 8 ? "classcast" : "npe";
      const k = e.spawn(kind, x + Math.cos(a) * d, y + Math.sin(a) * d); e.hp[k] = i < 8 ? 40 : 1e6; } })()`);
}

// The control: 22 ms of busy work in every 10th frame's update must show in the 95th percentile, or the probe
// misses slow frames and the test above proves nothing.
test("control: the probe sees 22 ms of extra work in every 10th frame", async ({ page }) => {
  test.setTimeout(60_000);
  await busy(page);
  // On "step", inside the probe's prestep-to-postrender window; on "prestep" it would run before the probe's mark.
  await page.evaluate(`(() => { let n = 0; window.game.events.on("step", () => {
    if (++n % 10) return; const end = performance.now() + 22; while (performance.now() < end); }); })()`);
  const { work } = await probe(page, 300);
  expect(percentile(work, 0.95)).toBeGreaterThan(20);
});

test("a busy run keeps Phaser's work per frame inside the 16.7 ms budget", async ({ page }) => {
  test.setTimeout(60_000);
  await busy(page);
  const { renderer, gaps, work } = await probe(page, 600);
  const report = {
    renderer,
    gapMedian: percentile(gaps, 0.5).toFixed(1),
    gapP95: percentile(gaps, 0.95).toFixed(1),
    workMedian: percentile(work, 0.5).toFixed(1),
    workP95: percentile(work, 0.95).toFixed(1),
  };
  console.log(JSON.stringify(report));
  expect(percentile(work, 0.95)).toBeLessThan(16.7);
});
