export const DROP_KINDS = ["hotfix", "pull", "kill", "release"] as const;
export type DropKind = (typeof DROP_KINDS)[number];

export const DROP_CHANCE: Record<DropKind, number> = {
  hotfix: 1 / 150,
  pull: 1 / 400,
  kill: 1 / 600,
  // Elites drop the RELEASE chest (quest 16); until they exist, a normal kill never does.
  release: 0,
};

export const DROP_LABEL: Record<DropKind, string> = {
  hotfix: "HOTFIX",
  pull: "GIT PULL",
  kill: "KILL -9",
  release: "RELEASE",
};

/** The drop one kill leaves, or undefined: one number from `random` against the chances in DROP_KINDS order. */
export function rollDrop(random: () => number): DropKind | undefined {
  let roll = random();
  for (let k = 0; k < DROP_KINDS.length; k++) {
    const kind = DROP_KINDS[k];
    if (roll < DROP_CHANCE[kind]) return kind;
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
