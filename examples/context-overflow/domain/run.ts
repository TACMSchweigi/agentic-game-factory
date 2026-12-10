import {
  type ChoiceId,
  isSkill,
  MAX_RANK,
  SKILL_IDS,
  SKILLS,
  type SkillId,
  UPGRADE_IDS,
  type UpgradeId,
} from "./skills";
import { seeded } from "./random";

// Hakui is fast and fragile: a swarm of NullPointerExceptions (6 damage each) crashes an idle Hakui within 30 s.
export const START = { hp: 60, speed: 110, pickup: 40 } as const;
export const INVULNERABLE_MS = 500;
export const CHOICES = 3;

/** Tokens from one level to the next: 5 for the first level-up, growing a little faster than linearly. */
export const xpToNext = (level: number) => Math.round(5 * level ** 1.3);

// What each upgrade does after `n` picks; the cards compare n with n + 1.
export const speedAt = (n: number) => START.speed * 1.12 ** n;
export const pickupAt = (n: number) => START.pickup * 1.4 ** n;
export const cooldownFactorAt = (n: number) => 0.9 ** n;
export const UPTIME = { maxHp: 20, heal: 30 } as const;

// The context window in k tokens; above ROT_AT of it, each shot goes astray with ROT_CHANCE.
export const MAX_CONTEXT = 100;
export const ROT_AT = 0.8;
export const ROT_CHANCE = 0.15;

/** One run of Hakui: health, tokens and levels, skill ranks, upgrades, the run clock and the level-up offer. */
export class Run {
  hp: number = START.hp;
  maxHp: number = START.hp;
  xp = 0;
  level = 1;
  kills = 0;
  ms = 0;
  crashed = false;
  /** Level-ups earned and not yet chosen. */
  pending = 0;
  readonly ranks: Record<SkillId, number> = { grep: 1, edit: 0, bash: 0, subagent: 0 };
  readonly upgrades: Record<UpgradeId, number> = { inference: 0, retrieval: 0, tier: 0, uptime: 0 };
  /** Damage each skill has dealt this run. */
  readonly dealt: Record<SkillId, number> = { grep: 0, edit: 0, bash: 0, subagent: 0 };
  /** The current offer, filled by offer(). */
  readonly choices: ChoiceId[] = [];
  /** Rolls for context rot; seed() makes them repeatable for a test. */
  random = seeded(Date.now());
  private invulnerableUntil = 0;

  get seconds() {
    return this.ms / 1000;
  }
  get xpToNext() {
    return xpToNext(this.level);
  }
  get speed() {
    return speedAt(this.upgrades.inference);
  }
  get pickup() {
    return pickupAt(this.upgrades.retrieval);
  }
  get cooldownFactor() {
    return cooldownFactorAt(this.upgrades.tier);
  }

  /** Context the skill ranks take, in k tokens. */
  get context() {
    let k = 0;
    for (const id of SKILL_IDS) k += this.ranks[id] * SKILLS[id].context;
    return k;
  }

  seed(seed: number) {
    this.random = seeded(seed);
  }

  /** Context rot: context is above ROT_AT of the window. */
  get rotting() {
    return this.context > MAX_CONTEXT * ROT_AT;
  }

  /** True when this shot hallucinates: ROT_CHANCE of the time while rotting. */
  astray() {
    return this.rotting && this.random() < ROT_CHANCE;
  }

  /** Sets `out` to a random unit vector: where a hallucinated shot goes. */
  stray(out: { x: number; y: number }) {
    const angle = this.random() * Math.PI * 2;
    out.x = Math.cos(angle);
    out.y = Math.sin(angle);
    return out;
  }

  /** Rate limit of a skill in ms, after Higher tier. */
  cooldown(skill: SkillId) {
    return SKILLS[skill].cooldown * this.cooldownFactor;
  }
  damage(skill: SkillId) {
    return SKILLS[skill].damage[this.ranks[skill] - 1];
  }
  power(skill: SkillId) {
    return SKILLS[skill].power[this.ranks[skill] - 1];
  }

  tick(ms: number) {
    this.ms += ms;
  }

  /** Contact damage, then a short invulnerability on the run clock. True when it landed. */
  hurt(amount: number) {
    if (this.crashed || this.ms < this.invulnerableUntil) return false;
    this.hp = Math.max(0, this.hp - amount);
    this.invulnerableUntil = this.ms + INVULNERABLE_MS;
    this.crashed = this.hp === 0;
    return true;
  }

  kill() {
    this.kills++;
  }

  /** Adds tokens; every full XP bar is one pending level-up. True when one is pending. */
  collect(tokens: number) {
    this.xp += tokens;
    while (this.xp >= this.xpToNext) {
      this.xp -= this.xpToNext;
      this.level++;
      this.pending++;
    }
    return this.pending > 0;
  }

  /** Fills `choices` with up to three distinct options: skills below their top rank and every upgrade. */
  offer(random: () => number) {
    const pool: ChoiceId[] = [...SKILL_IDS.filter((id) => this.ranks[id] < MAX_RANK), ...UPGRADE_IDS];
    this.choices.length = 0;
    while (this.choices.length < CHOICES && pool.length) {
      const index = Math.floor(random() * pool.length);
      this.choices.push(pool.splice(index, 1)[0]);
    }
    return this.choices;
  }

  /** Takes the offer's option at `index` and spends one pending level-up. */
  choose(index: number) {
    const id = this.choices[index];
    this.grant(id);
    this.pending = Math.max(0, this.pending - 1);
    this.choices.length = 0;
    return id;
  }

  /** Raises skill `id` a rank or takes upgrade `id` once, without spending a level-up: a RELEASE chest's reward. */
  grant(id: ChoiceId) {
    if (isSkill(id)) this.ranks[id]++;
    else this.upgrade(id);
  }

  heal(amount: number) {
    this.hp = Math.min(this.maxHp, this.hp + amount);
  }

  private upgrade(id: UpgradeId) {
    this.upgrades[id]++;
    if (id === "uptime") {
      this.maxHp += UPTIME.maxHp;
      this.hp = Math.min(this.maxHp, this.hp + UPTIME.heal);
    }
  }
}
