// What the site's unit tests share: a body that walks into the loose lines as Hakui does.
import { PUZZLES } from "./puzzles";
import { BuildSite, type Piece } from "./site";
import { MILD, PIECE_H } from "./site-layout";

export const RADIUS = 7;
/** One roll per puzzle, which also lays the lines out in another order each. */
export const ROLLS = PUZZLES.map((_, i) => (i + 0.5) / PUZZLES.length);

export function opened(roll = 0, kind = MILD) {
  const site = new BuildSite(() => roll, kind);
  site.open(1000, 600);
  return site;
}

/** Walks a body along dx, dy px a frame against the site until `done`; false when it never is. */
export function walk(
  site: BuildSite,
  body: { x: number; y: number },
  [dx, dy]: number[],
  done: () => boolean,
) {
  for (let frame = 0; frame < 2000 && !done(); frame++) {
    body.x += dx;
    body.y += dy;
    site.shove(body, RADIUS, dx, dy);
  }
  return done();
}

/**
 * Shoves `piece` into the slots: a mild site's one below them straight up, any other level with the middle one, then
 * sideways; a wild site's straight sideways.
 */
export function deliver(site: BuildSite, piece: Piece) {
  const target = site.kind === MILD ? site.slotY(1) : piece.y;
  const below = piece.x === site.slotX;
  const down = piece.y < target ? 1 : -1;
  const behind = {
    x: piece.x + site.pieceW / 2,
    y: piece.y + PIECE_H / 2 - down * (PIECE_H / 2 + RADIUS + 1),
  };
  walk(site, behind, [0, down], () => (below ? piece.slot >= 0 : Math.abs(piece.y - target) < 2));
  const right = piece.x < site.slotX ? 1 : -1;
  const beside = {
    x: piece.x + site.pieceW / 2 - right * (site.pieceW / 2 + RADIUS + 1),
    y: piece.y + PIECE_H / 2,
  };
  if (!walk(site, beside, [right, 0], () => piece.slot >= 0))
    throw new Error(`line ${piece.line} never reached a slot`);
}

/** Delivers the lines in `order`, wherever each lies. */
export function build(site: BuildSite, order: readonly number[]) {
  for (const line of order)
    deliver(
      site,
      site.pieces.find((piece) => piece.line === line)!,
    );
}

export function wait(site: BuildSite, ms: number) {
  for (let t = 0; t < ms; t += 16) site.tick(16);
}
