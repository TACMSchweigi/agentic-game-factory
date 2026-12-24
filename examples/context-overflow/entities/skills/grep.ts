import type Phaser from "phaser";
import { TINT } from "../../design/tokens";
import type { Run } from "../../domain/run";
import { MAX_RANK } from "../../domain/skills";
import type { Enemies } from "../enemies";
import { Beams } from "./beams";

// Long enough after the first beam to read as a second shot, short enough that the two read as one attack.
const ECHO_MS = 150;

/** Grep: a beam from Hakui toward the nearest enemy, hitting the first `power` enemies along it. */
export class Grep {
  private readonly beams: Beams;
  private readonly run: Run;
  // Ms until the echo fires; -1 while none is pending.
  private echo = -1;

  constructor(scene: Phaser.Scene, enemies: Enemies, run: Run, hit: (i: number) => void) {
    this.run = run;
    this.beams = new Beams(scene, enemies, run, { id: "grep", tint: TINT.hakuiLight }, (k) =>
      hit(enemies.slot[k]),
    );
  }

  /**
   * Fires at the nearest enemy in range and on screen; false when there is none. At rank 5
   * the shot fires again ECHO_MS later.
   */
  fire(x: number, y: number) {
    if (!this.shoot(x, y)) return false;
    if (this.run.ranks.grep === MAX_RANK) this.echo = ECHO_MS;
    return true;
  }

  /** Fades the beams and fires a pending echo from x, y, where Hakui is now. */
  update(ms: number, x: number, y: number) {
    if (this.echo >= 0) {
      this.echo -= ms;
      if (this.echo < 0 && this.run.ranks.grep) this.shoot(x, y);
    }
    this.beams.update(ms);
  }

  /** One beam, and with +1 PROJECTILE a second at the nearest enemy the first did not hit; false without a target. */
  private shoot(x: number, y: number) {
    this.beams.struck.fill(0);
    if (!this.beams.fire(x, y)) return false;
    if (this.run.projectile) this.beams.fire(x, y);
    return true;
  }
}
