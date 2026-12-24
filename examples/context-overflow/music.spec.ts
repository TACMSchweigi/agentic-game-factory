import { expect, type Page, test } from "@playwright/test";

// Measures what the game sends to the speakers: every node connected to the output also feeds an analyser. Without
// enemies nothing plays a sound effect, so whatever is heard is the music.

test.describe.configure({ mode: "parallel" });

const SCENE = "window.game.run";

async function load(page: Page) {
  await page.addInitScript(`(() => {
    window.starts = [];
    const { connect } = AudioNode.prototype;
    AudioNode.prototype.connect = function (to, ...rest) {
      if (to instanceof AudioDestinationNode && to.context instanceof AudioContext) {
        const analyser = new AnalyserNode(to.context, { fftSize: 8192 });
        connect.call(this, analyser);
        const samples = new Float32Array(analyser.fftSize);
        window.peak = () => {
          analyser.getFloatTimeDomainData(samples);
          return to.context.state === "running" ? samples.reduce((a, b) => Math.max(a, Math.abs(b)), 0) : 0;
        };
      }
      return connect.call(this, to, ...rest);
    };
    const { start } = AudioBufferSourceNode.prototype;
    AudioBufferSourceNode.prototype.start = function (when, offset, ...rest) {
      if (this.loop && this.context instanceof AudioContext) window.starts.push(offset);
      return start.call(this, when, offset, ...rest);
    };
  })()`);
  await page.goto("/examples/context-overflow/");
  await page.waitForFunction(`${SCENE}?.run && window.game.state === "running"`);
  await page.evaluate(`${SCENE}.spawner.update = () => {}; ${SCENE}.enemies.cull(0, 0, 0)`);
}

/** Opens a run with its music playing. */
async function open(page: Page) {
  await load(page);
  await page.keyboard.press("d");
  await heard(page);
}

const heard = (page: Page) =>
  expect.poll(() => page.evaluate<number>("window.peak()")).toBeGreaterThan(0.005);
/** Silent for half a second, longer than any rest in the loop. */
async function silent(page: Page) {
  await expect.poll(() => page.evaluate<number>("window.peak()")).toBe(0);
  for (let i = 0; i < 5; i++) {
    await page.waitForTimeout(100);
    expect(await page.evaluate<number>("window.peak()")).toBe(0);
  }
}

test("quest 24: the music starts with the first key press, and M silences it and brings it back", async ({
  page,
}) => {
  await load(page);
  await silent(page);
  await page.keyboard.press("d");
  await heard(page);
  await page.keyboard.press("m");
  await silent(page);
  await page.keyboard.press("m");
  await heard(page);
});

test("quest 24: the music plays through a level-up, and Esc halts it until the run goes on from there", async ({
  page,
}) => {
  await open(page);
  await page.keyboard.press("Escape");
  await silent(page);
  await page.keyboard.press("Escape");
  await heard(page);
  const starts = await page.evaluate<number[]>("window.starts");
  expect(starts).toHaveLength(2);
  expect(starts[0]).toBe(0);
  expect(starts[1]).toBeGreaterThan(0);
  await page.evaluate(`${SCENE}.tokens.drop(window.game.player.x, window.game.player.y, 20)`);
  await page.waitForFunction(`window.game.state === "levelup"`);
  await page.waitForTimeout(1000); // the level-up's own arpeggio is over
  await heard(page);
  expect(await page.evaluate("window.starts.length")).toBe(2);
});

test("quest 24: a crash stops the music, and the next run starts it from the top", async ({ page }) => {
  await open(page);
  await page.evaluate(`${SCENE}.run.hurt(1e9)`);
  await page.waitForFunction(`window.game.state === "crashed"`);
  await silent(page);
  await page.keyboard.press("r");
  await heard(page);
  expect(await page.evaluate("window.starts")).toEqual([0, 0]);
});

test("quest 24: a hidden tab is silent", async ({ page }) => {
  await open(page);
  const hide = (hidden: boolean) =>
    page.evaluate(`Object.defineProperty(document, "hidden", { value: ${hidden}, configurable: true });
      document.dispatchEvent(new Event("visibilitychange"))`);
  await hide(true);
  await silent(page);
  await hide(false);
  await heard(page);
});
