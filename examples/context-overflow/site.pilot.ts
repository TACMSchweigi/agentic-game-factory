// What the build sites' browser tests share: a quiet run at a site, and an autopilot that shoves its lines in.
import type { Page } from "@playwright/test";
import { openRun } from "./title.pilot";

export const SCENE = "window.game.run";
export const RUN = `${SCENE}.run`;
export const SITE = `${SCENE}.site`;
export const HAKUI = "window.game.player";
// Hakui's body against a line, and a line's height.
export const BODY = 7;
export const LINE_H = 20;

export type Piece = { line: number; x: number; y: number; slot: number };

/**
 * A quiet run (Hakui cannot die, no skill fires, no one spawns) that has just reached the opening time of the mild or
 * the wild site; its first new artifact is `artifact`.
 */
export async function openSite(page: Page, artifact: string, kind: "mild" | "wild" = "mild") {
  await openRun(page);
  await page.evaluate(`(() => { const s = ${SCENE}, r = s.run; r.hp = r.maxHp = 1e9; r.ranks.grep = 0;
    s.spawner.update = () => {}; s.enemies.alive.fill(0); s.enemies.sprites.forEach((e) => e.setVisible(false));
    s.builds.order.sort((a, b) => (b === "${artifact}") - (a === "${artifact}"));
    r.ms = ${kind === "wild" ? "s.builds.wild" : "s.site"}.openAt; })()`);
  await page.waitForFunction(`${SITE}.kind.name === "${kind}" && ${SITE}.state === "open"`);
}

/** Holds `key` with Hakui at x, y until `done`. */
async function shove(page: Page, [x, y]: [number, number], key: string, done: string) {
  // `void`: the sprite setPosition returns would be copied to the test with the whole game behind it, 3 s a call.
  await page.evaluate(`void ${HAKUI}.setPosition(${x}, ${y})`);
  await page.keyboard.down(key);
  await page.waitForFunction(done, undefined, { timeout: 20_000 });
  await page.keyboard.up(key);
}

/** Shoves the lines in by `order`: a mild site's first to the level of the middle slot, then each one sideways. */
export async function build(page: Page, order: readonly number[]) {
  for (const line of order) {
    const { index, piece, w, y, slotX, mild } = await page.evaluate<{
      index: number;
      piece: Piece;
      w: number;
      y: number;
      slotX: number;
      mild: boolean;
    }>(
      `(() => { const s = ${SITE}, index = s.pieces.findIndex((p) => p.line === ${line});
        return { index, piece: { ...s.pieces[index] }, w: s.pieceW, y: s.slotY(1), slotX: s.slotX,
          mild: s.kind.name === "mild" }; })()`,
    );
    const at = `${SITE}.pieces[${index}]`;
    const middle = piece.x + w / 2;
    if (mild && y > piece.y)
      await shove(page, [middle, piece.y - BODY - 2], "KeyS", `${at}.y > ${y - 3} || ${at}.slot >= 0`);
    else if (mild)
      await shove(
        page,
        [middle, piece.y + LINE_H + BODY + 2],
        "KeyW",
        piece.x === slotX ? `${at}.slot >= 0` : `${at}.y < ${y + 3} || ${at}.slot >= 0`,
      );
    if (piece.x === slotX) continue;
    const now = await page.evaluate<number>(`${at}.y`);
    const [x, key] = piece.x < slotX ? [piece.x - BODY - 2, "KeyD"] : [piece.x + w + BODY + 2, "KeyA"];
    await shove(page, [x as number, now + LINE_H / 2], key as string, `${at}.slot >= 0`);
  }
}

export const shot = (page: Page, path: string) => page.locator("canvas").screenshot({ path });
