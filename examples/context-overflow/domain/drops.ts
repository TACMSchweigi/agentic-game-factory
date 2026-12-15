export const DROP_KINDS = ["hotfix", "pull", "kill", "release"] as const;
export type DropKind = (typeof DROP_KINDS)[number];

export const DROP_CHANCE: Record<DropKind, number> = {
  hotfix: 1 / 200,
  pull: 1 / 550,
  kill: 1 / 800,
  // Elites drop the RELEASE chest (quest 18); until they exist, a normal kill never does.
  release: 0,
};

export const DROP_LABEL: Record<DropKind, string> = {
  hotfix: "HOTFIX",
  pull: "GIT PULL",
  kill: "KILL -9",
  release: "RELEASE",
};

// Each kill rolls, so drops would grow with the kill rate: a kind drops at most once per this many ms of run time.
export const DROP_COOLDOWN_MS: Record<DropKind, number> = {
  hotfix: 60_000,
  pull: 90_000,
  kill: 120_000,
  release: 0,
};

/** Run time each kind last dropped at, for rollDrop: none yet. */
export const neverDropped = (): Record<DropKind, number> => ({
  hotfix: -Infinity,
  pull: -Infinity,
  kill: -Infinity,
  release: -Infinity,
});

/**
 * The drop one kill at run time `now` leaves, or undefined: one number from `random` against the chances in
 * DROP_KINDS order. A kind still in its cooldown since `last` drops nothing; a drop sets its time in `last`.
 */
export function rollDrop(
  random: () => number,
  now: number,
  last: Record<DropKind, number>,
): DropKind | undefined {
  let roll = random();
  for (let k = 0; k < DROP_KINDS.length; k++) {
    const kind = DROP_KINDS[k];
    if (roll < DROP_CHANCE[kind]) {
      if (now - last[kind] < DROP_COOLDOWN_MS[kind]) return undefined;
      last[kind] = now;
      return kind;
    }
    roll -= DROP_CHANCE[kind];
  }
  return undefined;
}

/** HP a HOTFIX restores: 20 to 40% of max HP. */
export const hotfixHeal = (maxHp: number, random: () => number) => Math.round(maxHp * (0.2 + 0.2 * random()));

export type Release = { readonly name: string; readonly upgrades: number; readonly chance: number };
export const RELEASES: readonly Release[] = [
  { name: "PATCH", upgrades: 1, chance: 0.7 },
  { name: "MINOR", upgrades: 2, chance: 0.25 },
  { name: "MAJOR", upgrades: 3, chance: 0.05 },
];

/** The rarity a RELEASE chest opens as. */
export function rollRelease(random: () => number) {
  let roll = random();
  for (const release of RELEASES) {
    if (roll < release.chance) return release;
    roll -= release.chance;
  }
  return RELEASES[0];
}
