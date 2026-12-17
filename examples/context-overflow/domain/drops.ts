const ROLLED = ["hotfix", "pull", "kill"] as const;
/** A drop any kill can roll; a RELEASE chest comes only from an elite. */
type Rolled = (typeof ROLLED)[number];
export const DROP_KINDS = [...ROLLED, "release"] as const;
export type DropKind = (typeof DROP_KINDS)[number];

export const DROP_CHANCE: Record<Rolled, number> = {
  hotfix: 1 / 200,
  pull: 1 / 550,
  kill: 1 / 800,
};

export const DROP_LABEL: Record<DropKind, string> = {
  hotfix: "HOTFIX",
  pull: "GIT PULL",
  kill: "KILL -9",
  release: "RELEASE",
};

// Each kill rolls, so drops would grow with the kill rate: a kind drops at most once per this many ms of run time.
export const DROP_COOLDOWN_MS: Record<Rolled, number> = {
  hotfix: 60_000,
  pull: 90_000,
  kill: 120_000,
};

/** Run time each kind last dropped at, for rollDrop: none yet. */
export const neverDropped = (): Record<Rolled, number> => ({
  hotfix: -Infinity,
  pull: -Infinity,
  kill: -Infinity,
});

/**
 * The drop one kill at run time `now` leaves, or undefined: one number from `random` against the chances in
 * ROLLED order. A kind still in its cooldown since `last` drops nothing; a drop sets its time in `last`.
 */
export function rollDrop(
  random: () => number,
  now: number,
  last: Record<Rolled, number>,
): Rolled | undefined {
  let roll = random();
  for (let k = 0; k < ROLLED.length; k++) {
    const kind = ROLLED[k];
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
