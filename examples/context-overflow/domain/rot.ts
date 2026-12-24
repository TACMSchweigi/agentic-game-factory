/** The context window in k tokens before context.md. */
export const MAX_CONTEXT = 100;
// Context rot: above ROT_AT of the context window each shot may go astray, from ROT_CHANCE.from just past it up to
// ROT_CHANCE.full at a full window.
export const ROT_AT = 0.8;
export const ROT_CHANCE = { from: 0.15, full: 0.4 } as const;

/** The chance a shot goes astray with `context` of `max` k tokens taken: 0 out of rot, then rising in a line. */
export function rotChanceAt(context: number, max: number) {
  if (context <= max * ROT_AT) return 0;
  const depth = (context - max * ROT_AT) / (max * (1 - ROT_AT));
  return ROT_CHANCE.from + (ROT_CHANCE.full - ROT_CHANCE.from) * Math.min(1, depth);
}

/** Sets `out` to a random unit vector. */
export function strayed(random: () => number, out: { x: number; y: number }) {
  const angle = random() * Math.PI * 2;
  out.x = Math.cos(angle);
  out.y = Math.sin(angle);
  return out;
}
