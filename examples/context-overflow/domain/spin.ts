// Subagent's burst: the drones spin up over UP_MS, hold at PEAK times their resting speed for HOLD_MS, spin down over
// DOWN_MS. A burst starts each time Subagent's rate limit runs out, so the HUD sweep and Higher tier time it.
const UP_MS = 600;
const HOLD_MS = 1500;
const DOWN_MS = 600;
export const SPIN_PEAK = 3;
export const BURST_MS = UP_MS + HOLD_MS + DOWN_MS;

/** The drones' spin factor `ms` into a burst: 1 at rest, eased up to `peak`, held, eased back down to 1. */
export function spin(ms: number, peak = SPIN_PEAK) {
  const t = ms < UP_MS ? ms / UP_MS : ms < UP_MS + HOLD_MS ? 1 : (BURST_MS - ms) / DOWN_MS;
  const eased = Math.max(0, Math.min(1, t));
  return 1 + (peak - 1) * eased * eased * (3 - 2 * eased);
}
