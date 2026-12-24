import { type ArtifactId, ARTIFACTS, type Effect } from "./artifacts";
import { type Run } from "./run";
import { CATCH_MS, cooldownFactorAt, hotPathAt, START, thinkAt, UPTIME } from "./upgrades";
import { type ChoiceId, contextAt, isSkill, MAX_RANK, SKILLS, type SkillId, type UpgradeId } from "./skills";
import { PROJECTILE } from "./summaries";

/**
 * One line of a card or tooltip: a value before and after a pick; `now` is "-" where there is none yet, and `worse`
 * marks an artifact's drawback.
 */
export type Stat = { label: string; now: string; next: string; cost?: boolean; worse?: boolean };

const POWER: Record<SkillId, { label: string; unit: string }> = {
  grep: { label: "PIERCE", unit: "" },
  edit: { label: "ARC", unit: "DEG" },
  sed: { label: "PIERCE", unit: "" },
  xargs: { label: "PIERCE", unit: "" },
  bash: { label: "RADIUS", unit: "PX" },
  subagent: { label: "DRONES", unit: "" },
};

const seconds = (ms: number) => `${(ms / 1000).toFixed(1)}S`;
// TRY/CATCH's wait after `n` picks; "-" before the first and past the last.
const back = (n: number) => (CATCH_MS[n - 1] ? seconds(CATCH_MS[n - 1]) : "-");
const percent = (factor: number) => (factor === 1 ? "0%" : `-${Math.round((1 - factor) * 100)}%`);

/** A skill's values at `rank` (1 to MAX_RANK) after this run's upgrades and summaries: damage, power, rate limit. */
export function skillValues(id: SkillId, rank: number, run: Run) {
  const skill = SKILLS[id];
  const { label, unit } = POWER[id];
  return [
    { label: "DAMAGE", value: px(run.damageAt(id, rank)) },
    { label, value: `${px(run.powerAt(id, rank))}${unit}` },
    // Subagent's drones hit on their own; its rate limit is the wait from one burst's end to the next burst.
    {
      label: id === "subagent" ? "BURST WAIT" : "RATE LIMIT",
      value: seconds(skill.cooldown * run.cooldownFactor),
    },
    // A cost, neither better nor worse: the card shows it in its own colour.
    { label: "CONTEXT", value: `${contextAt(id, rank)}K`, cost: true },
  ];
}

/** What picking `id` changes for this run: every value the card shows, before and after. */
export function changes(run: Run, id: ChoiceId): Stat[] {
  if (!isSkill(id)) return upgradeChanges(run, id);
  const rank = run.ranks[id];
  return compare(run, id, rank, Math.min(rank + 1, MAX_RANK));
}

/** A skill's values at rank `from` against rank `to`; a rank of 0 shows "-". */
export function compare(run: Run, id: SkillId, from: number, to: number): Stat[] {
  const now = from ? skillValues(id, from, run) : undefined;
  const next = to ? skillValues(id, to, run) : undefined;
  return (next ?? now)!.map((stat, k) => ({
    label: stat.label,
    now: now ? now[k].value : "-",
    next: next ? next[k].value : "-",
    ...(stat.cost && { cost: true }),
  }));
}

function upgradeChanges(run: Run, id: UpgradeId): Stat[] {
  const n = run.upgrades[id];
  switch (id) {
    case "inference":
      return [{ label: "SPEED", now: px(run.speedWith(n)), next: px(run.speedWith(n + 1)) }];
    case "retrieval":
      return [{ label: "PICKUP", now: px(run.pickupWith(n)), next: px(run.pickupWith(n + 1)) }];
    case "tier":
      return [
        { label: "RATE LIMIT", now: percent(cooldownFactorAt(n)), next: percent(cooldownFactorAt(n + 1)) },
      ];
    case "think":
      return [{ label: "STILL DMG", now: signed(1 + thinkAt(n)), next: signed(1 + thinkAt(n + 1)) }];
    case "hotpath":
      return [
        {
          label: "MOVING DMG",
          now: signed(1 + hotPathAt(n, run.speed)),
          next: signed(1 + hotPathAt(n + 1, run.speed)),
        },
      ];
    case "trycatch":
      return [{ label: "BACK AFTER", now: back(n), next: back(n + 1) }];
    case "uptime": {
      const maxHp = run.maxHp + UPTIME.maxHp;
      return [
        { label: "MAX HP", now: String(run.maxHp), next: String(maxHp) },
        {
          label: "HP",
          now: String(Math.ceil(run.hp)),
          next: String(Math.ceil(Math.min(maxHp, run.hp + UPTIME.heal))),
        },
      ];
    }
  }
}

// `of`: the run's value now, times `factor` more; only move speed applies the factor before a cap.
const EFFECTS: Record<Effect, { label: string; of: (run: Run, factor?: number) => number }> = {
  damage: { label: "DAMAGE", of: (run, factor = 1) => run.damageMultiplier * factor },
  area: { label: "AREA", of: (run, factor = 1) => run.area * factor },
  rate: { label: "RATE LIMIT", of: (run, factor = 1) => run.cooldownFactor * factor },
  speed: {
    label: "MOVE SPEED",
    of: (run, factor = 1) =>
      run.speedWith(run.upgrades.inference, run.artifacts.factors.speed * factor) / START.speed,
  },
  taken: { label: "DAMAGE TAKEN", of: (run, factor = 1) => run.artifacts.factors.taken * factor },
  xp: { label: "XP", of: (run, factor = 1) => run.xpFactor * factor },
};

const signed = (factor: number) => {
  const change = Math.round((factor - 1) * 100);
  return `${change > 0 ? "+" : ""}${change}%`;
};

/** What taking artifact `id` changes: its bonus, then its drawback, each against a run without any bonus. */
export function artifactChanges(run: Run, id: ArtifactId): Stat[] {
  return run.artifacts.gains(id).map(([effect, factor], k) => {
    const { label, of } = EFFECTS[effect];
    return { label, now: signed(of(run)), next: signed(of(run, factor)), worse: k > 0 };
  });
}

/** What taking +1 PROJECTILE changes: a shot more for every skill, for less damage. */
export function projectileChanges(run: Run): Stat[] {
  const damage = run.damageMultiplier;
  return [
    { label: "PROJECTILES", now: "+0", next: "+1" },
    { label: "DAMAGE", now: signed(damage), next: signed(damage * PROJECTILE.damage), worse: true },
  ];
}

/** What an owned artifact does, for the pause tooltip. */
export const artifactNow = (run: Run, id: ArtifactId) =>
  ARTIFACTS[id].effects.map(([effect, mild, wild]) => ({
    label: EFFECTS[effect].label,
    value: signed(run.artifacts.wild === id ? wild : mild),
  }));

const px = (value: number) => String(Math.round(value));

/** What an owned upgrade does now, `n` picks in, for the pause tooltip. */
export function upgradeNow(run: Run, id: UpgradeId) {
  return upgradeChanges(run, id).map(({ label, now }) => ({ label, value: now }));
}
