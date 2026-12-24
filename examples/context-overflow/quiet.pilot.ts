// The run without a swarm that the browser tests of single enemies share.
import type { Page } from "@playwright/test";
import { openRun } from "./title.pilot";

export const SCENE = "window.game.run";

/**
 * A quiet run: Hakui cannot die, no skill fires and the director sends no one, so only the enemies a test places act.
 * In the page, `tick()` waits for the next frame and `frameOf(i)` is the picture enemy `i` shows.
 */
export async function quiet(page: Page) {
  await openRun(page);
  await page.evaluate(`(() => { const s = ${SCENE}, r = s.run, e = s.enemies; r.hp = r.maxHp = 1e9; r.ranks.grep = 0;
    s.spawner.update = () => {}; e.alive.fill(0); e.sprites.forEach((sprite) => sprite.setVisible(false));
    window.tick = () => new Promise((ok) => requestAnimationFrame(ok));
    window.frameOf = (i) => Number(e.sprites[i].frame.name); })()`);
}
