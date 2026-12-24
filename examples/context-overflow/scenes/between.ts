import type Phaser from "phaser";
import { earnedPrs, type Save } from "../domain/prs";
import type { RuleId } from "../domain/rules";
import type { Run } from "../domain/run";
import { BACK, CONFIRM, onKey } from "../systems/keys";
import { addPrs } from "../systems/save";
import { CrashPanel } from "../ui/crash";
import type { UiLayer } from "../ui/layer";
import { RulesScreen } from "./rules";

/**
 * Between runs: the crash panel with the merged PRs the run earned, and the rules screen that spends them. Enter on
 * the crash panel opens the rules and T the title, Esc or Backspace on the rules goes back; R on either starts a new session.
 */
export class Between {
  /** Merged PRs the run earned at its crash, and the saved PRs left to spend. */
  earned = 0;
  total = 0;
  private readonly crashPanel: CrashPanel;
  private readonly rules: RulesScreen;
  private run: Run | undefined;
  private save: Save | undefined;
  private screen: "crashed" | "rules" | undefined;

  constructor(scene: Phaser.Scene, layer: UiLayer, onState: (state: "crashed" | "rules") => void) {
    this.crashPanel = new CrashPanel(scene, layer);
    this.rules = new RulesScreen(scene, layer);
    onKey(scene, "keydown", ({ code, repeat }) => {
      // A held key repeats: without this, holding Enter would buy rank after rank.
      if (!this.screen || !this.save || repeat) return;
      if (code === "KeyR") scene.scene.restart();
      else if (this.screen === "crashed") {
        if (code === "KeyT") scene.scene.start("title");
        if (!CONFIRM.has(code)) return;
        onState((this.screen = "rules"));
        this.rules.open(this.save);
      } else if (BACK.has(code)) {
        this.rules.close();
        onState((this.screen = "crashed"));
        this.showCrash();
      } else this.rules.key(code);
    });
  }

  get selected(): RuleId {
    return this.rules.selected;
  }

  /** Pays the ended `run` its merged PRs into the save and shows the crash panel. */
  crash(run: Run) {
    this.run = run;
    this.screen = "crashed";
    this.earned = earnedPrs(run.seconds, run.kills, run.exited);
    this.save = addPrs(this.earned);
    this.showCrash();
  }

  private showCrash() {
    this.total = this.save!.prs;
    this.crashPanel.show(this.run!, this.earned, this.total);
  }
}
