// Hakui is fast and fragile: a swarm of NullPointerExceptions (6 damage each) crashes an idle Hakui within 30 s.
export const START = { hp: 60, speed: 110, pickup: 40 } as const;

// What each upgrade does after `n` picks; the cards compare n with n + 1. All move speed stops at SPEED_CAP px/s.
export const speedAt = (n: number) => START.speed * 1.12 ** n;
export const SPEED_CAP = 155;
export const pickupAt = (n: number) => START.pickup * 1.4 ** n;
export const cooldownFactorAt = (n: number) => 0.9 ** n;
export const UPTIME = { maxHp: 20, heal: 30 } as const;
