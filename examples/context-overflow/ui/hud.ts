import type Phaser from "phaser";
import type { Run } from "../domain/run";
import type { SkillId } from "../domain/skills";
import { SkillBar } from "./hud/skills";
import { TopBar } from "./hud/top";
import type { UiLayer } from "./layer";

/** The run's HUD: XP, level, HP, timer and kills along the top, the owned skills along the bottom. */
export class Hud {
  private readonly top: TopBar;
  private readonly skills: SkillBar;

  constructor(scene: Phaser.Scene, layer: UiLayer) {
    this.top = new TopBar(scene, layer);
    this.skills = new SkillBar(scene, layer);
  }

  update(run: Run, cooldownLeft: Record<SkillId, number>, now: number) {
    this.top.update(run);
    this.skills.update(run, cooldownLeft, now);
  }
}
