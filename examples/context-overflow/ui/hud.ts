import type Phaser from "phaser";
import type { ArtifactId } from "../domain/artifacts";
import type { Run } from "../domain/run";
import type { ChoiceId, SkillId } from "../domain/skills";
import { ArtifactSlots } from "./hud/artifacts";
import { SkillBar } from "./hud/skills";
import { Tooltip } from "./hud/tooltip";
import { TopBar } from "./hud/top";
import { UpgradeBar } from "./hud/upgrades";
import type { UiLayer } from "./layer";

/**
 * The run's HUD: XP, level, HP, timer and kills along the top, the owned skills along the bottom, the owned upgrades
 * in the bottom-left corner, the artifacts in the bottom-right one, and on the pause screen a tooltip for the hovered
 * skill, upgrade, artifact or context bar.
 */
export class Hud {
  private readonly top: TopBar;
  private readonly skills: SkillBar;
  private readonly upgrades: UpgradeBar;
  private readonly artifacts: ArtifactSlots;
  private readonly tooltip: Tooltip;

  constructor(scene: Phaser.Scene, layer: UiLayer) {
    this.top = new TopBar(scene, layer);
    this.skills = new SkillBar(scene, layer);
    this.upgrades = new UpgradeBar(scene, layer);
    this.artifacts = new ArtifactSlots(scene, layer);
    this.tooltip = new Tooltip(scene, layer);
  }

  update(run: Run, cooldownLeft: Record<SkillId, number>) {
    this.top.update(run);
    this.skills.update(run, cooldownLeft);
    this.upgrades.update(run);
    this.artifacts.update(run);
  }

  /** Shows the tooltip of `over`, else of whatever HUD slot covers x, y on the UI grid, or hides it. */
  hover(run: Run, x: number, y: number, over?: ChoiceId | ArtifactId) {
    const id = over ?? this.skills.at(x, y) ?? this.upgrades.at(x, y) ?? this.artifacts.at(x, y);
    if (id) this.tooltip.show(run, id, x);
    else if (this.top.overContext(x, y)) this.tooltip.context(run, this.top.belowContext);
    else this.tooltip.hide();
  }

  hideTooltip() {
    this.tooltip.hide();
  }
}
