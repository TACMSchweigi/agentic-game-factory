// The exceptions that swarm Hakui and when they come. Speeds in art px per second, Hakui runs at START.speed.
import type { EliteKind } from "./elites";
import { START } from "./upgrades";

export type EnemyKind = "npe" | "runtime" | "checked" | "factory" | "ioob" | "classcast" | EliteKind;

/**
 * A ranged kind stops `keep` px from Hakui and every `every` ms, with Hakui within `range` px, fires a straight shot;
 * from `volley` seconds of run time on it fires the two of volley.ts beside it. Its eye is red for the last `glow` ms
 * before a shot.
 */
export type Shot = {
  every: number;
  keep: number;
  range: number;
  speed: number;
  damage: number;
  volley?: number;
  glow: number;
};

/** A kind that takes `share` of a roll's range, once the run is `from` seconds old; what no row takes is an NPE. */
type Share = { kind: EnemyKind; share: number; from?: number };

/**
 * `radius`: contact and hit radius, art px. `stride`: ms per movement frame. `stuns`: a hit knocks Hakui back and stuns
 * it. `hatch`: spawns `count` enemies around itself every `every` ms, each of a kind rolled on `mix`,
 * its mouth glowing for the last `glow` ms, and spits them outwards at `spit` px/s. `pair`: a single spawn brings a
 * second one this often. `ranged`: see Shot. `dodges`: the first hit does no harm and teleports it next to Hakui. A kind
 * has `hatch` or `ranged`, never both: they share one timer. `dives`: see dive.ts. `bites`: its mouth is wide open within
 * this many px of Hakui. `act`: ms it shows its act: a stunning hit, a hatch, a shot or a dodge. `elite`: nothing pushes it, it comes back when outrun, and the
 * last elite alive leaves a RELEASE chest. `splits`: at each of these shares of its HP, highest first, it becomes two,
 * both with the HP left. `charges`: see charge.ts. `leaks`: see heap.ts.
 */
export type EnemyStats = {
  hp: number;
  speed: number;
  damage: number;
  tokens: number;
  radius: number;
  stride: number;
  stuns?: true;
  act?: number;
  bites?: number;
  dives?: true;
  hatch?: { every: number; count: number; glow: number; spit: number; mix: readonly Share[] };
  pair?: number;
  ranged?: Shot;
  dodges?: true;
  elite?: true;
  splits?: readonly number[];
  charges?: true;
  leaks?: true;
};

export const ENEMIES: Record<EnemyKind, EnemyStats> = {
  npe: { hp: 10, speed: 62, damage: 6, tokens: 1, radius: 6, stride: 200, bites: 40 },
  // Faster than Hakui (110): it cannot be outrun, only killed.
  runtime: { hp: 6, speed: 140, damage: 4, tokens: 1, radius: 4, stride: 100, pair: 0.5, dives: true },
  checked: { hp: 45, speed: 48, damage: 8, tokens: 3, radius: 8, stride: 320, stuns: true, act: 300 },
  factory: {
    hp: 90,
    speed: 22,
    damage: 8,
    tokens: 6,
    radius: 12,
    stride: 420,
    act: 250,
    hatch: {
      every: 4000,
      count: 3,
      glow: 600,
      // Carries an NPE about 20 px.
      spit: 200,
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
    stride: 160,
    act: 150,
    ranged: { every: 2500, keep: 110, range: 220, speed: START.speed, damage: 7, volley: 420, glow: 400 },
  },
  classcast: { hp: 25, speed: 70, damage: 14, tokens: 4, radius: 7, stride: 240, dodges: true, act: 200 },
  // 600 damage kills the whole family: 40 HP between two splits, for 1, 2, 4 and 8 of them.
  soe: {
    hp: 160,
    speed: 55,
    damage: 12,
    tokens: 5,
    radius: 12,
    stride: 200,
    elite: true,
    splits: [0.75, 0.5, 0.25],
    charges: true,
  },
  oom: { hp: 1000, speed: 26, damage: 20, tokens: 40, radius: 17, stride: 200, elite: true, leaks: true },
};

const NO_SPLITS: readonly number[] = [];

/** The HP at which an enemy of `kind` with `hp` of its `maxHp` splits next, or 0. */
export function nextSplit(kind: EnemyKind, maxHp: number, hp: number) {
  const { splits = NO_SPLITS } = ENEMIES[kind];
  for (let s = 0; s < splits.length; s++) if (maxHp * splits[s] < hp) return maxHp * splits[s];
  return 0;
}

/** The most HP it can have now: its HP at spawn, or for a split one the HP at the split that made it. */
export function ceiling(kind: EnemyKind, maxHp: number, hp: number) {
  const { splits = NO_SPLITS } = ENEMIES[kind];
  for (let s = splits.length - 1; s >= 0; s--) if (maxHp * splits[s] >= hp) return maxHp * splits[s];
  return maxHp;
}

/** Run time in seconds from which enemies grow each minute: HP, speed, spawn rate and swarm cap. */
export const LATE = 300;
/** Run time in seconds from which every enemy and the spawns run faster still. */
export const HYPER = 600;
const GROWTH = { hp: 0.05, speed: 0.01, spawns: 0.03, swarm: 2 } as const;
const HYPER_BOOST = 1.15;

const lateMinutes = (seconds: number) => Math.max(0, seconds - LATE) / 60;
// What `rate` per late minute and HYPER multiply a pace by at run time `seconds`.
const grow = (rate: number, seconds: number) =>
  (1 + rate * lateMinutes(seconds)) * (seconds >= HYPER ? HYPER_BOOST : 1);

/** What an enemy spawned at run time `seconds` multiplies its HP by. */
export const hpScale = (seconds: number) => 1 + GROWTH.hp * lateMinutes(seconds);

/** What every enemy's walk at run time `seconds` multiplies its speed by. */
export const speedScale = (seconds: number) => grow(GROWTH.speed, seconds);

/** Seconds between two single spawns: one every 0.7 s at the start, 0.15 s at LATE, shorter every minute after. */
export function spawnInterval(seconds: number) {
  return Math.max(0.15, 0.7 - seconds / 545) / grow(GROWTH.spawns, seconds);
}

/** A swarm of NullPointerExceptions arrives together every SWARM_EVERY seconds, bigger each time. */
export const SWARM_EVERY = 12;
export function swarmSize(seconds: number) {
  return Math.min(40 + Math.floor(GROWTH.swarm * lateMinutes(seconds)), 8 + Math.floor(seconds / 20));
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
