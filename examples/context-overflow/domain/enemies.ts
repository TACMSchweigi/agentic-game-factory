// The exceptions that swarm Hakui and when they come. Speeds in art px per second, Hakui runs at START.speed.
export type EnemyKind = "npe";

export type EnemyStats = { hp: number; speed: number; damage: number; tokens: number };

export const ENEMIES: Record<EnemyKind, EnemyStats> = {
  npe: { hp: 10, speed: 62, damage: 6, tokens: 1 },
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
