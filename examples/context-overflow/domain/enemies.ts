// The exceptions that swarm Hakui and when they come. Speeds in art px per second, Hakui runs at START.speed.
import type { EliteKind } from "./elites";
import { START } from "./run";

export type EnemyKind = "npe" | "runtime" | "checked" | "factory" | "ioob" | "classcast" | EliteKind;

/** A ranged kind stops `keep` px from Hakui and every `every` ms, with Hakui within `range` px, fires a straight shot. */
export type Shot = { every: number; keep: number; range: number; speed: number; damage: number };

/** A kind that takes `share` of a roll's range, once the run is `from` seconds old; what no row takes is an NPE. */
type Share = { kind: EnemyKind; share: number; from?: number };

/**
 * `radius`: contact and hit radius, art px. `stuns`: a hit knocks Hakui back and stuns it. `hatch`: spawns `count`
 * enemies around itself every `every` ms, each of a kind rolled on `mix`. `pair`: a single spawn brings a second one
 * this often. `ranged`: see Shot. `dodges`: the first hit does no harm and teleports it next to Hakui. A kind has
 * `hatch` or `ranged`, never both: they share one timer. `elite`: nothing pushes it, it comes back when outrun, and the
 * last elite alive leaves a RELEASE chest. `splits`: at each of these shares of its HP, highest first, it becomes two,
 * both with the HP left. `charges`: see charge.ts. `leaks`: see heap.ts.
 */
export type EnemyStats = {
  hp: number;
  speed: number;
  damage: number;
  tokens: number;
  radius: number;
  stuns?: true;
  hatch?: { every: number; count: number; mix: readonly Share[] };
  pair?: number;
  ranged?: Shot;
  dodges?: true;
  elite?: true;
  splits?: readonly number[];
  charges?: true;
  leaks?: true;
};

export const ENEMIES: Record<EnemyKind, EnemyStats> = {
  npe: { hp: 10, speed: 62, damage: 6, tokens: 1, radius: 6 },
  // Faster than Hakui (110): it cannot be outrun, only killed.
  runtime: { hp: 6, speed: 140, damage: 4, tokens: 1, radius: 4, pair: 0.5 },
  checked: { hp: 45, speed: 48, damage: 8, tokens: 3, radius: 8, stuns: true },
  factory: {
    hp: 90,
    speed: 22,
    damage: 8,
    tokens: 6,
    radius: 12,
    hatch: {
      every: 4000,
      count: 3,
      mix: [
        { kind: "ioob", share: 0.05 },
        { kind: "classcast", share: 0.05 },
      ],
    },
  },
  ioob: {
    hp: 20,
    speed: 50,
    damage: 6,
    tokens: 3,
    radius: 7,
    ranged: { every: 2500, keep: 110, range: 220, speed: START.speed, damage: 7 },
  },
  classcast: { hp: 25, speed: 70, damage: 14, tokens: 4, radius: 7, dodges: true },
  // 600 damage kills the whole family: 40 HP between two splits, for 1, 2, 4 and 8 of them.
  soe: {
    hp: 160,
    speed: 70,
    damage: 12,
    tokens: 5,
    radius: 12,
    elite: true,
    splits: [0.75, 0.5, 0.25],
    charges: true,
  },
  oom: { hp: 1000, speed: 26, damage: 20, tokens: 40, radius: 17, elite: true, leaks: true },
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

const MIX: readonly Share[] = [
  { kind: "runtime", from: 40, share: 0.1 },
  { kind: "checked", from: 60, share: 0.2 },
  { kind: "factory", from: 100, share: 0.05 },
];

/** The kind `mix` gives a roll in [0, 1) at run time `seconds`. */
export function pickKind(mix: readonly Share[], roll: number, seconds = 0): EnemyKind {
  let left = roll;
  for (let m = 0; m < mix.length; m++) {
    if (seconds < (mix[m].from ?? 0)) continue;
    left -= mix[m].share;
    if (left < 0) return mix[m].kind;
  }
  return "npe";
}

/** The kind of a single spawn at run time `seconds`, for a roll in [0, 1). */
export const spawnKind = (seconds: number, roll: number) => pickKind(MIX, roll, seconds);
