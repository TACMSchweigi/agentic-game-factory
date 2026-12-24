// Hakui is fast and fragile: a swarm of NullPointerExceptions (6 damage each) crashes an idle Hakui within 30 s.
export const START = { hp: 60, speed: 110, pickup: 40 } as const;

// What each upgrade does after `n` picks; the cards compare n with n + 1. All move speed stops at SPEED_CAP px/s.
export const speedAt = (n: number) => START.speed * 1.12 ** n;
export const SPEED_CAP = 155;
export const pickupAt = (n: number) => START.pickup * 1.4 ** n;
export const cooldownFactorAt = (n: number) => 0.9 ** n;
export const UPTIME = { maxHp: 20, heal: 30 } as const;

// LONG THINK: standing still this long builds up its whole damage bonus, `thinkAt`.
export const THINK_MS = 2000;
export const thinkAt = (n: number) => 0.2 * n;
// HOT PATH: the share of the speed gained since the start that each pick adds as damage.
export const hotPathAt = (n: number, speed: number) => 0.5 * n * Math.max(0, speed / START.speed - 1);
/** TRY/CATCH: ms without a hit until it is back, after 1, 2 and 3 picks. */
export const CATCH_MS: readonly number[] = [10_000, 8000, 6000];
export const catches = (n: number, unhurtMs: number) => n > 0 && unhurtMs >= CATCH_MS[n - 1];
