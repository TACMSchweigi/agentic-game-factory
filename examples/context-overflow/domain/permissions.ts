import { CHOICES, type Offering, pool } from "./offer";
import { draw } from "./random";
import type { ChoiceId } from "./skills";

/** A run with a level-up's cards on offer. */
type Asking = Offering & { readonly choices: ChoiceId[] };

/** What the level-up could offer besides the cards on offer. */
const others = (run: Asking) => pool(run, false).filter((id) => !run.choices.includes(id));

/** permissions.md in a run: new deals (ASK) and denials of a card for the rest of the run (DENY), on level-ups only. */
export class Permissions {
  asks: number;
  denials: number;
  /** The picks DENY removed. */
  readonly denied: ChoiceId[] = [];

  constructor(uses: number) {
    this.asks = this.denials = uses;
  }

  /** Deals new cards, old ones only where too few others are left; false, unspent, where there is no other. */
  ask(run: Asking, random: () => number) {
    const fresh = others(run);
    if (!this.asks || !fresh.length) return false;
    this.asks--;
    const old = run.choices.splice(0);
    draw(fresh, run.choices, CHOICES, random);
    draw(old, run.choices, CHOICES, random);
    return true;
  }

  /** Removes the card at `index` and deals another in its place; false, unspent, for the last card or one denied before. */
  deny(run: Asking, index: number, random: () => number) {
    const id = run.choices[index];
    const fresh = others(run);
    // `pool` offers denied picks again once nothing else is left.
    if (!this.denials || this.denied.includes(id) || run.choices.length + fresh.length < 2) return false;
    this.denials--;
    this.denied.push(id);
    const dealt: ChoiceId[] = [];
    draw(fresh, dealt, 1, random);
    run.choices.splice(index, 1, ...dealt);
    return true;
  }
}
