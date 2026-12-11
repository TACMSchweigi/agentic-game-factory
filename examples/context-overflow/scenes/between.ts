import type Phaser from "phaser";
import { earnedPrs, type Save } from "../domain/prs";
import type { RuleId } from "../domain/rules";
import type { Run } from "../domain/run";
import { CONFIRM, onKey } from "../systems/keys";
import { addPrs, buyRule } from "../systems/save";
import { CrashPanel } from "../ui/crash";
import type { UiLayer } from "../ui/layer";
import { RulesPanel } from "../ui/rules";

const MOVES: Record<string, number> = { ArrowUp: -1, KeyW: -1, ArrowDown: 1, KeyS: 1 };

/**
 * Between runs: the crash panel with the merged PRs the run earned, and the rules screen that spends them. Enter on
 * the crash panel opens the rules, where the arrows (or W/S) move, Enter (or Space) buys the next rank of the rule
 * file under the cursor and Esc goes back; R on either starts a new session.
 */
export class Between {
  /** Merged PRs the run earned at its crash, and the saved PRs left to spend. */
  earned = 0;
  total = 0;
  private readonly crashPanel: CrashPanel;
  private readonly rules: RulesPanel;
  private run: Run | undefined;
  private save: Save | undefined;
  private screen: "crashed" | "rules" | undefined;

  constructor(scene: Phaser.Scene, layer: UiLayer, onState: (state: "crashed" | "rules") => void) {
    this.crashPanel = new CrashPanel(scene, layer);
    this.rules = new RulesPanel(scene, layer);
    onKey(scene, "keydown", ({ code, repeat }) => {
      // A held key repeats: without this, holding Enter would buy rank after rank.
      if (!this.screen || !this.save || repeat) return;
      if (code === "KeyR") scene.scene.restart();
      else if (this.screen === "crashed") {
        if (!CONFIRM.has(code)) return;
        onState((this.screen = "rules"));
        this.rules.show(this.save);
      } else if (code === "Escape") {
        this.rules.hide();
        onState((this.screen = "crashed"));
        this.showCrash();
      } else if (CONFIRM.has(code)) this.rules.show(buyRule(this.save, this.rules.selected));
      else if (code in MOVES) {
        this.rules.move(MOVES[code]);
        this.rules.show(this.save);
      }
    });
  }

  get selected(): RuleId {
    return this.rules.selected;
  }

  /** Pays the crashed `run` its merged PRs into the save and shows the crash panel. */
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
