import { CATCH_MS } from "./upgrades";

// Each skill rank reads its column of the arrays.
export type SkillId = "grep" | "edit" | "sed" | "xargs" | "bash" | "subagent";
export type UpgradeId = "inference" | "retrieval" | "tier" | "uptime" | "think" | "hotpath" | "trycatch";
export type ChoiceId = SkillId | UpgradeId;

export const MAX_RANK = 5;
export const SKILL_IDS: readonly SkillId[] = ["grep", "edit", "sed", "xargs", "bash", "subagent"];
export const NO_SKILLS: Readonly<Record<SkillId, number>> = {
  grep: 0,
  edit: 0,
  sed: 0,
  xargs: 0,
  bash: 0,
  subagent: 0,
};
export const NO_UPGRADES: Readonly<Record<UpgradeId, number>> = {
  inference: 0,
  retrieval: 0,
  tier: 0,
  uptime: 0,
  think: 0,
  hotpath: 0,
  trycatch: 0,
};
export const UPGRADE_IDS = Object.keys(NO_UPGRADES) as readonly UpgradeId[];

export type Skill = {
  name: string;
  /** What one rank does, on the level-up card. */
  text: string;
  /** Rate limit between two shots, ms; Subagent's is between two bursts. */
  cooldown: number;
  damage: readonly number[];
  /** Grep, SED and XARGS: pierce. Edit: arc in degrees. Bash: blast radius in px. Subagent: drones. */
  power: readonly number[];
  /** What rank 5 adds on top, on its level-up card and in the pause tooltip. */
  special: string;
  /** Context each rank takes, in k tokens. */
  context: number;
  /** What the first rank takes on top. */
  extra?: number;
};

export const SKILLS: Record<SkillId, Skill> = {
  grep: {
    name: "GREP",
    text: "PIERCING BEAM AT THE NEAREST EXCEPTION",
    special: "ECHO: EVERY BEAM FIRES AGAIN",
    cooldown: 900,
    damage: [10, 13, 16, 20, 25],
    power: [1, 2, 3, 4, 6],
    context: 8,
  },
  edit: {
    name: "EDIT",
    text: "ARC SWIPE WHERE YOU MOVE, KNOCKS BACK",
    special: "EVERY 3RD SWIPE CUTS ALL AROUND, 30% WIDER",
    cooldown: 1300,
    damage: [14, 18, 22, 27, 33],
    power: [100, 130, 160, 200, 250],
    context: 10,
  },
  // At rank 1 about 33 damage a second on one enemy against 81 for Grep 5 and Edit 5 together, at rank 5 with its echo
  // 122: the merge is a dip that the 70k of context it frees pays back.
  sed: {
    name: "SED",
    text: "SWIPE THAT FLIES AT THE NEAREST EXCEPTION",
    special: "ECHO: EVERY SWIPE FLIES AGAIN",
    cooldown: 900,
    damage: [30, 36, 42, 48, 55],
    power: [6, 7, 8, 10, 12],
    context: 14,
    extra: 6,
  },
  // 80k at rank 5, so XARGS alone stays just out of context rot. Against one enemy 28 damage a second at rank 1 and 63 at
  // rank 5, below the 71 of Grep 5 and Bash 5 together: its blasts pay that back in a swarm.
  xargs: {
    name: "XARGS",
    text: "BEAM THAT SETS OFF A BLAST ON EVERY HIT",
    special: "CHAIN: A BLAST'S KILL SETS OFF ONE MORE",
    cooldown: 1200,
    damage: [34, 42, 52, 63, 75],
    power: [3, 4, 5, 6, 8],
    context: 15,
    extra: 5,
  },
  bash: {
    name: "BASH",
    text: "EXPLOSION ON THE DENSEST CLUSTER",
    special: "EVERY 3RD BLAST LEAVES A BURNING FIELD",
    cooldown: 2600,
    damage: [22, 26, 30, 35, 40],
    power: [32, 40, 48, 56, 66],
    context: 15,
  },
  subagent: {
    name: "SUBAGENT",
    text: "ORBITING DRONES SPIN UP AND KNOCK BACK",
    special: "EVERY 2ND BURST SPIRALS OUT WIDE",
    cooldown: 2500,
    damage: [5, 6, 7, 8, 9],
    power: [1, 2, 3, 4, 5],
    context: 12,
  },
};

/** `max`: the picks after which it is no longer offered. */
export const UPGRADES: Record<UpgradeId, { name: string; text: string; max?: number }> = {
  inference: { name: "FASTER INFERENCE", text: "+12% MOVE SPEED" },
  retrieval: { name: "LARGER RETRIEVAL", text: "+40% PICKUP RADIUS" },
  tier: { name: "HIGHER TIER", text: "-10% RATE LIMIT ON ALL SKILLS" },
  uptime: { name: "UPTIME", text: "+20 MAX HP AND HEAL 30" },
  think: { name: "LONG THINK", text: "STAND 2 S FOR +20% DAMAGE, A STEP DROPS IT", max: 3 },
  hotpath: { name: "HOT PATH", text: "MOVING ADDS HALF YOUR EXTRA SPEED AS DAMAGE" },
  trycatch: { name: "TRY/CATCH", text: "CATCHES ONE HIT, BACK AFTER A WHILE UNHURT", max: CATCH_MS.length },
};

/** Context skill `id` takes at `rank`, in k tokens. */
export const contextAt = (id: SkillId, rank: number) =>
  rank ? (SKILLS[id].extra ?? 0) + SKILLS[id].context * rank : 0;

export const isSkill = (id: ChoiceId): id is SkillId => id in SKILLS;
