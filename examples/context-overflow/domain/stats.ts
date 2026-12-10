import { cooldownFactorAt, pickupAt, type Run, speedAt, UPTIME } from "./run";
import { type ChoiceId, isSkill, MAX_RANK, SKILLS, type SkillId, type UpgradeId } from "./skills";

/** One line of a card or tooltip: a value before and after a pick; `now` is "-" where there is none yet. */
export type Stat = { label: string; now: string; next: string; cost?: boolean };

const POWER: Record<SkillId, { label: string; unit: string }> = {
  grep: { label: "PIERCE", unit: "" },
  edit: { label: "ARC", unit: "DEG" },
  bash: { label: "RADIUS", unit: "PX" },
  subagent: { label: "DRONES", unit: "" },
};

const seconds = (ms: number) => `${(ms / 1000).toFixed(1)}S`;
const percent = (factor: number) => (factor === 1 ? "0%" : `-${Math.round((1 - factor) * 100)}%`);

/** A skill's values at `rank` (1 to MAX_RANK) with its rate limit scaled by `factor`: damage, power, rate limit. */
export function skillValues(id: SkillId, rank: number, factor: number) {
  const skill = SKILLS[id];
  const { label, unit } = POWER[id];
  return [
    { label: "DAMAGE", value: String(skill.damage[rank - 1]) },
    { label, value: `${skill.power[rank - 1]}${unit}` },
    // Subagent's drones hit on their own; its rate limit is the wait from one burst's end to the next burst.
    { label: id === "subagent" ? "BURST WAIT" : "RATE LIMIT", value: seconds(skill.cooldown * factor) },
    // A cost, neither better nor worse: the card shows it in its own colour.
    { label: "CONTEXT", value: `${skill.context * rank}K`, cost: true },
  ];
}

/** What picking `id` changes for this run: every value the card shows, before and after. */
export function changes(run: Run, id: ChoiceId): Stat[] {
  if (!isSkill(id)) return upgradeChanges(run, id);
  const rank = run.ranks[id];
  const next = skillValues(id, Math.min(rank + 1, MAX_RANK), run.cooldownFactor);
  const now = rank ? skillValues(id, rank, run.cooldownFactor) : undefined;
  return next.map((stat, k) => ({
    label: stat.label,
    now: now ? now[k].value : "-",
    next: stat.value,
    ...(stat.cost && { cost: true }),
  }));
}

function upgradeChanges(run: Run, id: UpgradeId): Stat[] {
  const n = run.upgrades[id];
  switch (id) {
    case "inference":
      return [{ label: "SPEED", now: px(speedAt(n)), next: px(speedAt(n + 1)) }];
    case "retrieval":
      return [{ label: "PICKUP", now: px(pickupAt(n)), next: px(pickupAt(n + 1)) }];
    case "tier":
      return [
        { label: "RATE LIMIT", now: percent(cooldownFactorAt(n)), next: percent(cooldownFactorAt(n + 1)) },
      ];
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

const px = (value: number) => String(Math.round(value));

/** What an owned upgrade does now, `n` picks in, for the pause tooltip. */
export function upgradeNow(run: Run, id: UpgradeId) {
  return upgradeChanges(run, id).map(({ label, now }) => ({ label, value: now }));
}
