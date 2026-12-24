import { type ArtifactId, ARTIFACTS } from "./artifacts";
import { mergeInto } from "./compaction";
import { kindsOf, MAX_KINDS } from "./offer";
import type { Run } from "./run";
import { type ChoiceId, contextAt, isSkill, MAX_RANK, SKILLS, type SkillId, UPGRADES } from "./skills";
import { artifactChanges, changes, compare, projectileChanges, type Stat } from "./stats";
import { PROJECTILE, SUMMARIES, type SummaryId, summaryPercent } from "./summaries";

/**
 * What one card of the pick panel shows; `warn` marks a pick that overflows the context window and draws its context
 * cost in the context rot's amber, and `loss` marks a pick that lowers its values, which then show the value before in green and after in red.
 */
export type CardContent = {
  name: string;
  tag: string;
  text: string;
  special: string;
  stats: Stat[];
  warn?: boolean;
  loss?: boolean;
};

/** A level-up card: a skill's next rank or an upgrade, marked where it would overflow the context window. */
export function choiceCard(run: Run, id: ChoiceId): CardContent {
  if (!isSkill(id)) {
    const n = run.upgrades[id];
    const { name, text } = UPGRADES[id];
    const special = n ? "" : `POM.XML HOLDS ${MAX_KINDS} KINDS, THIS IS NUMBER ${kindsOf(run.upgrades) + 1}`;
    return {
      name,
      tag: n ? `UPGRADE ${n} > ${n + 1}` : "NEW UPGRADE",
      text,
      special,
      stats: changes(run, id),
    };
  }
  const rank = run.ranks[id];
  const overflows = run.overflows(id);
  return {
    name: SKILLS[id].name,
    tag: rank === 0 ? "NEW" : `RANK ${rank} > ${rank + 1}`,
    text: SKILLS[id].text,
    special: rank + 1 === MAX_RANK ? `+ ${SKILLS[id].special}` : "",
    stats: changes(run, id),
    warn: overflows,
  };
}

/** A /compact card: a merge into `id`, or a skill to halve. */
export function compactingCard(run: Run, id: SkillId) {
  const pair = mergeInto(run, id);
  return pair ? mergeCard(run, id, pair) : halvingCard(run, id);
}

/** `into`'s rank 1 values, and its context against what the two skills it replaces take now. */
function mergeCard(run: Run, into: SkillId, [a, b]: readonly [SkillId, SkillId]): CardContent {
  const taken = contextAt(a, run.rankOf(a)) + contextAt(b, run.rankOf(b));
  return {
    name: SKILLS[into].name,
    tag: `MERGE ${SKILLS[a].name} + ${SKILLS[b].name}`,
    text: `REPLACES ${SKILLS[a].name} AND ${SKILLS[b].name} FOR THE REST OF THE RUN`,
    special: `+ ${SKILLS[into].text}`,
    stats: compare(run, into, 0, 1).map((stat) => (stat.cost ? { ...stat, now: `${taken}K` } : stat)),
  };
}

/** The skill's values now against half its ranks. */
function halvingCard(run: Run, id: SkillId): CardContent {
  const rank = run.rankOf(id);
  const half = Math.floor(rank / 2);
  return {
    name: SKILLS[id].name,
    tag: `RANK ${rank} > ${half}`,
    text: half ? "HALVE ITS RANKS" : "DROP IT",
    special: rank === MAX_RANK ? `- ${SKILLS[id].special}` : "",
    stats: compare(run, id, rank, half),
    loss: true,
  };
}

/** A summary card: the bonus so far against the bonus after one more pick. */
export function summaryCard(run: Run, id: SummaryId): CardContent {
  if (id === "projectile") {
    const { name, text } = PROJECTILE;
    return { name, tag: "RARE SUMMARY", text, special: "", stats: projectileChanges(run) };
  }
  const n = run.summaries[id];
  const { name, text } = SUMMARIES[id];
  return {
    name,
    tag: n ? `SUMMARY ${n} > ${n + 1}` : "NEW SUMMARY",
    text,
    special: "",
    stats: [{ label: name, now: summaryPercent(id, n), next: summaryPercent(id, n + 1) }],
  };
}

/** A successful build's card: the artifact's bonus and its drawback, an owned one's going wild. */
export function artifactCard(run: Run, id: ArtifactId): CardContent {
  const { name, text } = ARTIFACTS[id];
  const tag = run.artifacts.owned.includes(id) ? "MILD > WILD" : "NEW ARTIFACT";
  return { name, tag, text, special: "", stats: artifactChanges(run, id) };
}

/** The last card, which declines every artifact. */
export const LEAVE_CARD: CardContent = {
  name: "LEAVE IT",
  tag: "NO CHANGE",
  text: "NO NEW BONUS, NO NEW DRAWBACK",
  special: "",
  stats: [],
};
