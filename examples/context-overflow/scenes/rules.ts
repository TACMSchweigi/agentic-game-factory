import type Phaser from "phaser";
import type { Save } from "../domain/prs";
import { CONFIRM, MOVES } from "../systems/keys";
import { buyRule } from "../systems/save";
import type { UiLayer } from "../ui/layer";
import { RulesPanel } from "../ui/rules";

/**
 * The rules screen, opened from the title or after a crash: the arrows (or W/S) move, Enter (or Space) buys the next
 * rank of the rule file under the cursor. The scene that opened it closes it.
 */
export class RulesScreen {
  private readonly panel: RulesPanel;
  private save: Save | undefined;

  constructor(scene: Phaser.Scene, layer: UiLayer) {
    this.panel = new RulesPanel(scene, layer);
  }

  get selected() {
    return this.panel.selected;
  }

  open(save: Save) {
    this.save = save;
    this.panel.show(save);
  }

  close() {
    this.panel.hide();
  }

  key(code: string) {
    if (CONFIRM.has(code)) buyRule(this.save!, this.panel.selected);
    else if (code in MOVES) this.panel.move(MOVES[code]);
    else return;
    this.panel.show(this.save!);
  }
}
