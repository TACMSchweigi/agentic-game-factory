// The exceptions that swarm Hakui and when they come. Speeds in art px per second, Hakui runs at START.speed.
export type EnemyKind = "npe" | "runtime" | "checked" | "factory";

/**
 * `radius`: contact and hit radius, art px. `stuns`: a hit knocks Hakui back and stuns it. `hatch`: spawns `npes`
 * NullPointerExceptions around itself every `every` ms. `pair`: a single spawn brings a second one this often.
 */
export type EnemyStats = {
  hp: number;
  speed: number;
  damage: number;
  tokens: number;
  radius: number;
  stuns?: true;
  hatch?: { every: number; npes: number };
  pair?: number;
};

export const ENEMIES: Record<EnemyKind, EnemyStats> = {
  npe: { hp: 10, speed: 62, damage: 6, tokens: 1, radius: 6 },
  // Faster than Hakui (110): it cannot be outrun, only killed.
  runtime: { hp: 6, speed: 140, damage: 4, tokens: 1, radius: 4, pair: 0.5 },
  checked: { hp: 45, speed: 48, damage: 8, tokens: 3, radius: 8, stuns: true },
  factory: { hp: 90, speed: 22, damage: 8, tokens: 6, radius: 12, hatch: { every: 4000, npes: 3 } },
};

/** Seconds between two single spawns: one every 0.7 s at the start, down to 0.15 s after five minutes. */
export function spawnInterval(seconds: number) {
  return Math.max(0.15, 0.7 - seconds / 545);
}

/** A swarm of NullPointerExceptions arrives together every SWARM_EVERY seconds, bigger each time. */
export const SWARM_EVERY = 12;
export function swarmSize(seconds: number) {
  return Math.min(40, 8 + Math.floor(seconds / 20));
}

// Each kind joins the single spawns after `from` seconds and then takes `share` of them; the rest are NPEs.
const MIX: readonly { kind: EnemyKind; from: number; share: number }[] = [
  { kind: "runtime", from: 40, share: 0.1 },
  { kind: "checked", from: 60, share: 0.2 },
  { kind: "factory", from: 100, share: 0.05 },
];

/** The kind of a single spawn at run time `seconds`, for a roll in [0, 1). */
export function pickKind(seconds: number, roll: number): EnemyKind {
  let left = roll;
  for (let m = 0; m < MIX.length; m++) {
    if (seconds < MIX[m].from) continue;
    left -= MIX[m].share;
    if (left < 0) return MIX[m].kind;
  }
  return "npe";
}
