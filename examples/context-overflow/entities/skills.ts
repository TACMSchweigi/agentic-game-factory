import type Phaser from "phaser";
import type { Run } from "../domain/run";
import { NO_SKILLS, SKILL_IDS, type SkillId } from "../domain/skills";
import type { Enemies } from "./enemies";
import { Bash } from "./skills/bash";
import { Edit } from "./skills/edit";
import { Grep } from "./skills/grep";
import { Sed } from "./skills/sed";
import { Subagent } from "./skills/subagent";
import { Xargs } from "./skills/xargs";

/**
 * Hakui's skills. Each owned skill fires when its rate limit has run out and restarts it; Grep, SED, XARGS and Bash wait at 0
 * while nothing is in range, so they fire the moment something is. Subagent's rate limit times its burst.
 */
export class Skills {
  /** Fraction of each skill's rate limit still to wait, 0..1; 0 for a skill not owned. */
  readonly cooldownLeft: Record<SkillId, number> = { ...NO_SKILLS };
  private readonly timers: Record<SkillId, number> = { ...NO_SKILLS };
  private readonly grep: Grep;
  private readonly edit: Edit;
  private readonly sed: Sed;
  private readonly xargs: Xargs;
  private readonly bash: Bash;
  private readonly subagent: Subagent;

  private readonly run: Run;
  // Ms a blocked pipeline still keeps every skill from firing and hitting.
  private blocked = 0;

  constructor(scene: Phaser.Scene, enemies: Enemies, run: Run) {
    this.run = run;
    const hit =
      (id: SkillId) =>
      (i: number, scale = 1) => {
        // A swipe may outlast its skill, which /compact can take away.
        if (!enemies.alive[i] || this.blocked > 0 || !run.ranks[id]) return;
        const crit = run.crit();
        const amount = run.damage(id) * scale * (crit ? 2 : 1) * (enemies.weak[i] ? 2 : 1);
        const dodged = enemies.dodge[i];
        enemies.damage(i, amount, crit);
        if (!dodged) run.dealt[id] += amount;
      };
    this.grep = new Grep(scene, enemies, run, hit("grep"));
    this.edit = new Edit(scene, enemies, run, hit("edit"));
    this.sed = new Sed(scene, enemies, run, hit("sed"));
    this.xargs = new Xargs(scene, enemies, run, hit("xargs"));
    this.bash = new Bash(scene, enemies, run, hit("bash"));
    this.subagent = new Subagent(scene, enemies, run, hit("subagent"));
  }

  /** Stops every skill for `ms`: none fires or hits, and the HUD shows a full sweep over each. */
  block(ms: number) {
    this.blocked = ms;
    this.subagent.rest(ms);
  }

  /** Fires every skill that is ready; faceX, faceY is Hakui's last move direction. */
  update(ms: number, x: number, y: number, faceX: number, faceY: number) {
    const { run, timers } = this;
    this.blocked = Math.max(0, this.blocked - ms);
    // Before Grep and SED fire: a shot's echo then waits its full delay, rather than losing this frame's ms at once.
    this.grep.update(ms, x, y);
    this.sed.update(ms, x, y);
    if (this.ready("grep", ms)) this.fired("grep", this.grep.fire(x, y));
    if (this.ready("edit", ms)) this.fired("edit", this.edit.fire(x, y, faceX, faceY));
    if (this.ready("sed", ms)) this.fired("sed", this.sed.fire(x, y));
    if (this.ready("xargs", ms)) this.fired("xargs", this.xargs.fire(x, y));
    if (this.ready("bash", ms)) this.fired("bash", this.bash.fire(x, y));
    this.subagent.update(ms, x, y);
    timers.subagent = run.ranks.subagent ? this.subagent.timer : 0;
    this.edit.update(ms, x, y);
    this.xargs.update(ms);
    this.bash.update(ms);
    for (const id of SKILL_IDS) this.left(id);
  }

  /** Counts the skill's timer down; true when it is owned and its rate limit has run out. */
  private ready(id: SkillId, ms: number) {
    if (!this.run.ranks[id] || this.blocked > 0) return false;
    this.timers[id] = Math.max(0, this.timers[id] - ms);
    return this.timers[id] === 0;
  }

  /** Restarts the skill's rate limit once it fired; one without a target stays ready. */
  private fired(id: SkillId, fired: boolean) {
    if (fired) this.timers[id] = this.run.cooldown(id);
  }

  private left(id: SkillId) {
    const left = this.blocked > 0 ? 1 : Math.min(1, this.timers[id] / this.run.cooldown(id));
    this.cooldownLeft[id] = this.run.ranks[id] ? left : 0;
  }
}
