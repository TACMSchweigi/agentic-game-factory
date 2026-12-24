import type Phaser from "phaser";
import { type CardContent, choiceCard, compactingCard, summaryCard } from "../domain/cards";
import { mergeInto } from "../domain/compaction";
import type { Run } from "../domain/run";
import { isSkill, type SkillId } from "../domain/skills";
import { sfx } from "../systems/sound";
import { Choices } from "../ui/choices";
import type { UiLayer } from "../ui/layer";

// The screen the picks show: a level-up's cards, /compact's skills, or the summaries after a skill is chosen.
type PickStep = "levelup" | "compact" | "summary";

/** What the run's state becomes: both /compact screens are "compact", and "running" once the picks close. */
export type PickState = "levelup" | "compact" | "running";

/**
 * A level-up's picks. A card that would overflow the context window opens /compact: halve a skill or merge two, take a summary,
 * then the card applies, or /compact comes back while it still overflows. Esc steps back a screen, and nothing changes
 * until the summary is taken.
 */
export class Picks {
  private readonly run: Run;
  private readonly panel: Choices;
  private readonly onState: (state: PickState) => void;
  private step: PickStep | undefined;
  // The level-up card waiting for /compact, and the skill chosen to halve.
  private card = -1;
  private skill: SkillId = "grep";

  constructor(scene: Phaser.Scene, layer: UiLayer, run: Run, onState: (state: PickState) => void) {
    this.run = run;
    this.onState = onState;
    this.panel = new Choices(
      scene,
      layer,
      (index) => this.choose(index),
      () => this.back(),
    );
  }

  /** Offers a level-up's cards; `from` is the side they slide in from, 0 for none. */
  offer(from = 0) {
    sfx.levelUp();
    this.run.offer(Math.random);
    this.levelUp(from);
  }

  private choose(index: number) {
    const { run } = this;
    if (this.step === "levelup") {
      const id = run.choices[index];
      if (isSkill(id) && run.overflows(id)) {
        this.card = index;
        run.held = id;
        return this.compact(1);
      }
      run.choose(index);
      return this.next();
    }
    if (this.step === "compact") {
      this.skill = run.compactable[index];
      const cards = run.offerSummaries().map((id) => summaryCard(run, id));
      return this.show("summary", "SUMMARY", "PICK WHAT THE SUMMARY KEEPS   BACKSPACE BACK", cards, 1);
    }
    run.compact(this.skill, run.summaryChoices[index]);
    sfx.compact();
    if (!run.held) return this.next();
    if (run.overflows(run.held)) return this.compact(1);
    run.held = undefined;
    run.choose(this.card);
    this.next();
  }

  private back() {
    if (this.step === "summary") this.compact(-1);
    else if (this.step === "compact") {
      this.run.held = undefined;
      this.levelUp(-1);
    }
  }

  private next() {
    if (this.run.pending > 0) return this.offer(1);
    this.panel.hide();
    this.step = undefined;
    this.onState("running");
  }

  private levelUp(from: number) {
    const cards = this.run.choices.map((id) => choiceCard(this.run, id));
    this.show("levelup", "LEVEL UP", "1 2 3, OR ARROWS AND ENTER", cards, from);
  }

  private compact(from: number) {
    const cards = this.run.offerCompaction().map((id) => compactingCard(this.run, id));
    const pick = this.run.compactable.some((id) => mergeInto(this.run, id))
      ? "MERGE TWO SKILLS OR HALVE ONE"
      : "PICK A SKILL TO HALVE";
    this.show("compact", "/COMPACT", `CONTEXT FULL: ${pick}   BACKSPACE BACK`, cards, from);
  }

  private show(step: PickStep, title: string, hint: string, cards: readonly CardContent[], from: number) {
    this.step = step;
    this.panel.show(title, hint, cards, from);
    this.onState(step === "levelup" ? "levelup" : "compact");
  }
}
