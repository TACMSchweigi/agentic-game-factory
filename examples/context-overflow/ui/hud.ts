import type Phaser from "phaser";
import type { Run } from "../domain/run";
import type { ChoiceId, SkillId } from "../domain/skills";
import { SkillBar } from "./hud/skills";
import { Tooltip } from "./hud/tooltip";
import { TopBar } from "./hud/top";
import { UpgradeBar } from "./hud/upgrades";
import type { UiLayer } from "./layer";

/**
 * The run's HUD: XP, level, HP, timer and kills along the top, the owned skills along the bottom, the owned upgrades
 * in the bottom-left corner, and on the pause screen a tooltip for the hovered skill, upgrade or context bar.
 */
export class Hud {
  private readonly top: TopBar;
  private readonly skills: SkillBar;
  private readonly upgrades: UpgradeBar;
  private readonly tooltip: Tooltip;

  constructor(scene: Phaser.Scene, layer: UiLayer) {
    this.top = new TopBar(scene, layer);
    this.skills = new SkillBar(scene, layer);
    this.upgrades = new UpgradeBar(scene, layer);
    this.tooltip = new Tooltip(scene, layer);
  }

  update(run: Run, cooldownLeft: Record<SkillId, number>) {
    this.top.update(run);
    this.skills.update(run, cooldownLeft);
    this.upgrades.update(run);
  }

  /** Shows the tooltip of `over`, else of whatever HUD slot covers x, y on the UI grid, or hides it. */
  hover(run: Run, x: number, y: number, over?: ChoiceId) {
    const id = over ?? this.skills.at(x, y) ?? this.upgrades.at(x, y);
    if (id) this.tooltip.show(run, id, x);
    else if (this.top.overContext(x, y)) this.tooltip.context(run, this.top.belowContext);
    else this.tooltip.hide();
  }

  hideTooltip() {
    this.tooltip.hide();
  }
}
