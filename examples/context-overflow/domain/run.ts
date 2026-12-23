import { compactionOffer, compactSkill, obtainable } from "./compaction";
import {
  type ChoiceId,
  contextAt,
  isSkill,
  SKILL_IDS,
  SKILLS,
  type SkillId,
  UPGRADE_IDS,
  type UpgradeId,
} from "./skills";
import { Artifacts } from "./artifacts";
import { draw, seeded } from "./random";
import { ROT_AT, rotChanceAt } from "./rot";
import { NO_RULES, RULE_IDS, ruleBonus, type RuleId, type RuleRanks } from "./rules";
import { NO_SUMMARIES, PROJECTILE, SUMMARY_IDS, summaryBonus, type SummaryId } from "./summaries";

// Hakui is fast and fragile: a swarm of NullPointerExceptions (6 damage each) crashes an idle Hakui within 30 s.
export const START = { hp: 60, speed: 110, pickup: 40 } as const;
export const INVULNERABLE_MS = 500;
// retry.md: a crash that a revive catches leaves Hakui at this share of its max HP, invulnerable this long.
export const REVIVE = { hp: 0.5, ms: 2000 } as const;
// A CheckedException's hit throws Hakui back at `knock` art px/s (about 40 px) and stuns it a little longer than the
// invulnerability, then not again for `immune` ms.
export const STUN = { ms: 650, immune: 1500, knock: 270 } as const;
export const CHOICES = 3;
/** Run time in seconds at which System.exit(0) comes for Hakui. */
export const EXIT_AT = 30 * 60;

/** Tokens from one level to the next: 5 for the first level-up, growing a little faster than linearly. */
export const xpToNext = (level: number) => Math.round(5 * level ** 1.3);

// What each upgrade does after `n` picks; the cards compare n with n + 1. All move speed stops at SPEED_CAP px/s.
export const speedAt = (n: number) => START.speed * 1.12 ** n;
export const SPEED_CAP = 155;
export const pickupAt = (n: number) => START.pickup * 1.4 ** n;
export const cooldownFactorAt = (n: number) => 0.9 ** n;
export const UPTIME = { maxHp: 20, heal: 30 } as const;

// The context window in k tokens before context.md.
export const MAX_CONTEXT = 100;

/** One run of Hakui: health, tokens and levels, skill ranks, upgrades, the run clock and the level-up offer. */
export class Run {
  hp: number = START.hp;
  maxHp: number = START.hp;
  xp = 0;
  level = 1;
  kills = 0;
  ms = 0;
  crashed = false;
  /** Whether System.exit(0) ended the run. */
  exited = false;
  /** Level-ups earned and not yet chosen. */
  pending = 0;
  readonly ranks: Record<SkillId, number> = { grep: 1, edit: 0, sed: 0, bash: 0, subagent: 0 };
  /** Whether /compact merged Grep and Edit into SED. */
  merged = false;
  readonly upgrades: Record<UpgradeId, number> = { inference: 0, retrieval: 0, tier: 0, uptime: 0 };
  /** Damage each skill has dealt this run. */
  readonly dealt: Record<SkillId, number> = { grep: 0, edit: 0, sed: 0, bash: 0, subagent: 0 };
  /** The current offer, filled by offer(). */
  readonly choices: ChoiceId[] = [];
  /** Summaries taken on /compact, by kind. */
  readonly summaries = { ...NO_SUMMARIES };
  readonly artifacts = new Artifacts();
  /** Context a failed wild build's log takes until a build succeeds, in k tokens. */
  log = 0;
  /** The skills /compact offers to halve, SED to merge Grep and Edit into, filled by offerCompaction(). */
  readonly compactable: SkillId[] = [];
  /** The summaries /compact offers, filled by offerSummaries(). */
  readonly summaryChoices: SummaryId[] = [];
  /** Rolls for context rot, crits and the summary offer; seed() makes them repeatable for a test. */
  random = seeded(Date.now());
  private invulnerableUntil = 0;
  private stunnedUntil = -Infinity;
  /** The overflowing skill pick that waits for /compact, which counts it as taken already. */
  held: SkillId | undefined;
  /** Crashes retry.md still catches this run. */
  revives: number;
  /** What each rule file bought before this run adds, fixed for the run, so the getters that read it allocate nothing. */
  private readonly bonus = { ...NO_RULES };

  constructor(rules: Readonly<RuleRanks> = NO_RULES) {
    for (const id of RULE_IDS) this.bonus[id] = ruleBonus(id, rules[id]);
    this.revives = this.bonus.retry;
  }

  get stunned() {
    return this.ms < this.stunnedUntil;
  }
  get seconds() {
    return this.ms / 1000;
  }
  get xpToNext() {
    return xpToNext(this.level);
  }
  get speed() {
    return this.speedWith(this.upgrades.inference);
  }
  get pickup() {
    return this.pickupWith(this.upgrades.retrieval);
  }
  /** Move speed after `n` Faster inference picks, performance.md and the artifacts' `factor`, at most SPEED_CAP. */
  speedWith(n: number, factor = this.artifacts.factors.speed) {
    return Math.min(SPEED_CAP, speedAt(n) * (1 + this.rule("performance")) * factor);
  }
  /** Pickup radius after `n` Larger retrieval picks and caching.md. */
  pickupWith(n: number) {
    return pickupAt(n) * (1 + this.rule("caching"));
  }
  /** What the rule file `id` adds this run. */
  rule(id: RuleId) {
    return this.bonus[id];
  }
  get invulnerableLeft() {
    return Math.max(0, this.invulnerableUntil - this.ms);
  }
  /** The chance a hit deals double damage: critical.md. */
  get critChance() {
    return this.bonus.critical;
  }
  /** True for a critical hit, critChance of the time; without critical.md no roll, so the seeded rolls stay as they were. */
  crit() {
    return this.critChance > 0 && this.random() < this.critChance;
  }
  /** The context window in k tokens, context.md included. */
  get maxContext() {
    return MAX_CONTEXT + this.rule("context");
  }
  get cooldownFactor() {
    const summary = 1 - summaryBonus("rate", this.summaries.rate);
    return cooldownFactorAt(this.upgrades.tier) * summary * this.artifacts.factors.rate;
  }
  get damageMultiplier() {
    return (
      (this.projectile ? PROJECTILE.damage : 1) *
      (1 + summaryBonus("damage", this.summaries.damage) + this.rule("review")) *
      this.artifacts.factors.damage
    );
  }
  /** Whether +1 PROJECTILE was taken: every skill fires once more. */
  get projectile() {
    return this.summaries.projectile > 0;
  }
  /** Scales Bash's radius, Edit's blade, the drones' orbit and Grep's beam width. */
  get area() {
    return (1 + summaryBonus("area", this.summaries.area) + this.rule("scope")) * this.artifacts.factors.area;
  }

  /** Scales the XP of every token. */
  get xpFactor() {
    return (1 + summaryBonus("tokens", this.summaries.tokens)) * this.artifacts.factors.xp;
  }

  /** Context the skill ranks and the build log take, in k tokens. */
  get context() {
    let k = this.log;
    for (const id of SKILL_IDS) k += contextAt(id, this.ranks[id]);
    return k;
  }

  seed(seed: number) {
    this.random = seeded(seed);
  }

  /** Context rot: context is above ROT_AT of the window. */
  get rotting() {
    return this.context > this.maxContext * ROT_AT;
  }

  /** The chance a shot goes astray now. */
  get rotChance() {
    return rotChanceAt(this.context, this.maxContext);
  }

  /** True when this shot hallucinates, rotChance of the time. */
  astray() {
    return this.rotting && this.random() < this.rotChance;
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
    return this.damageAt(skill, this.ranks[skill]);
  }
  power(skill: SkillId) {
    return this.powerAt(skill, this.ranks[skill]);
  }
  /** A skill's damage at `rank`, after the DAMAGE summary: what it deals, and what its card shows. */
  damageAt(skill: SkillId, rank: number) {
    return SKILLS[skill].damage[rank - 1] * this.damageMultiplier;
  }
  /** A skill's power at `rank`; Bash's is a radius, so AREA widens it; Subagent's extra projectile is a drone. */
  powerAt(skill: SkillId, rank: number) {
    if (skill === "subagent" && this.projectile) return SKILLS.subagent.power[rank - 1] + 1;
    return SKILLS[skill].power[rank - 1] * (skill === "bash" ? this.area : 1);
  }

  tick(ms: number) {
    this.ms += ms;
  }

  /**
   * Contact damage, then a short invulnerability on the run clock; a crash a revive catches leaves REVIVE.hp of max HP
   * and REVIVE.ms of invulnerability. True when it landed.
   */
  hurt(amount: number) {
    if (this.crashed || this.ms < this.invulnerableUntil) return false;
    this.hp = Math.max(0, this.hp - amount * this.artifacts.factors.taken);
    this.invulnerableUntil = this.ms + INVULNERABLE_MS;
    if (this.hp === 0 && this.revives > 0) {
      this.revives--;
      this.hp = this.maxHp * REVIVE.hp;
      this.invulnerableUntil = this.ms + REVIVE.ms;
    }
    this.crashed = this.hp === 0;
    return true;
  }

  /** System.exit(0) ends the run, whatever the HP or invulnerability. */
  exit() {
    this.hp = 0;
    this.crashed = this.exited = true;
  }

  /** Stuns Hakui for STUN.ms, unless a stun ended less than STUN.immune ms ago; true when it took hold. */
  stun() {
    if (this.ms < this.stunnedUntil + STUN.immune) return false;
    this.stunnedUntil = this.ms + STUN.ms;
    return true;
  }

  kill() {
    this.kills++;
  }

  /** Adds tokens; every full XP bar is one pending level-up. True when one is pending. */
  collect(tokens: number) {
    this.xp += tokens * this.xpFactor;
    while (this.xp >= this.xpToNext) {
      this.xp -= this.xpToNext;
      this.level++;
      this.pending++;
    }
    return this.pending > 0;
  }

  /**
   * Fills `choices` with up to three distinct options: skills below their top rank and every upgrade; with `fitting`,
   * only skills whose next rank still fits the context window, as a RELEASE chest rolls. None that does nothing.
   */
  offer(random: () => number, fitting = false) {
    const skills = SKILL_IDS.filter((id) => obtainable(this, id) && !(fitting && this.overflows(id)));
    const upgrades = UPGRADE_IDS.filter((id) => id !== "inference" || this.speed < SPEED_CAP);
    this.choices.length = 0;
    draw([...skills, ...upgrades], this.choices, CHOICES, random);
    return this.choices;
  }

  /** True when taking `id` would push context past the window: the pick needs /compact first. */
  overflows(id: ChoiceId) {
    if (!isSkill(id)) return false;
    const rank = this.ranks[id];
    return this.context - contextAt(id, rank) + contextAt(id, rank + 1) > this.maxContext;
  }

  /** A skill's rank as /compact sees it: one more for the held pick. */
  rankOf(id: SkillId) {
    return this.ranks[id] + (id === this.held ? 1 : 0);
  }

  /** Fills `compactable` with the three skills /compact offers. */
  offerCompaction() {
    this.compactable.splice(0, Infinity, ...compactionOffer(this, CHOICES));
    return this.compactable;
  }

  /**
   * Fills `summaryChoices` with three distinct summaries, +1 PROJECTILE now and then in place of the last; an offer
   * stands until compact() takes it, so no re-roll.
   */
  offerSummaries() {
    if (this.summaryChoices.length) return this.summaryChoices;
    draw([...SUMMARY_IDS], this.summaryChoices, CHOICES, this.random);
    if (!this.projectile && this.random() < PROJECTILE.chance)
      this.summaryChoices[CHOICES - 1] = "projectile";
    return this.summaryChoices;
  }

  /** /compact: halves `skill` or merges into it, and takes `summary`. Compacting the held pick uses the pick up. */
  compact(skill: SkillId, summary: SummaryId) {
    if (compactSkill(this, skill)) {
      this.held = undefined;
      this.spend();
    }
    this.summaries[summary]++;
    this.compactable.length = 0;
    this.summaryChoices.length = 0;
  }

  /** Takes the offer's option at `index` and spends one pending level-up. */
  choose(index: number) {
    const id = this.choices[index];
    this.grant(id);
    this.spend();
    return id;
  }

  private spend() {
    this.pending = Math.max(0, this.pending - 1);
    this.choices.length = 0;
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
