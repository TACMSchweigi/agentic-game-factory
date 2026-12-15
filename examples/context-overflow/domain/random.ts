const STEP = 0x6d2b79f5;

/** One roll in [0, 1) from `state` (mulberry32's output step): the same state gives the same roll. */
export function mix(state: number) {
  let t = (state + STEP) >>> 0;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

/** A seeded random source in [0, 1) (mulberry32): the same seed gives the same rolls, so a test can count them. */
export function seeded(seed: number) {
  let state = seed >>> 0;
  return () => {
    const roll = mix(state);
    state = (state + STEP) >>> 0;
    return roll;
  };
}

/** Moves entries of `pool`, each drawn at random, into `out` until it holds `count` or the pool is empty. */
export function draw<T>(pool: T[], out: T[], count: number, random: () => number) {
  while (out.length < count && pool.length) out.push(pool.splice(Math.floor(random() * pool.length), 1)[0]);
}
