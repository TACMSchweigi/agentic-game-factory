import { spawnInterval, SWARM_EVERY, swarmSize } from "./enemies";

/** When enemies arrive: single spawns on a shrinking interval, and a growing swarm every SWARM_EVERY seconds. */
export class Director {
  private untilSingle = 0;
  private untilSwarm = SWARM_EVERY * 1000;

  /** Advances by `ms` at run time `seconds`; the spawns due now, singles and swarm size (0 when none). */
  tick(ms: number, seconds: number, due: { singles: number; swarm: number }) {
    due.singles = 0;
    due.swarm = 0;
    this.untilSingle -= ms;
    while (this.untilSingle <= 0) {
      due.singles++;
      this.untilSingle += spawnInterval(seconds) * 1000;
    }
    this.untilSwarm -= ms;
    if (this.untilSwarm <= 0) {
      due.swarm = swarmSize(seconds);
      this.untilSwarm += SWARM_EVERY * 1000;
    }
    return due;
  }
}
