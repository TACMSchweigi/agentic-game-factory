// What a build site's successful build offers: a strong bonus with a drawback, for the rest of the run.
export type ArtifactId = "react" | "html" | "diagram";
/** What an artifact multiplies; `taken` is the damage Hakui takes. */
export type Effect = "damage" | "area" | "rate" | "speed" | "taken" | "xp";

export const ARTIFACT_IDS: readonly ArtifactId[] = ["react", "html", "diagram"];

/** `effects`: the bonus, then the drawback, each a factor on what the run has by then: mild, and once it went wild. */
export const ARTIFACTS: Record<
  ArtifactId,
  { name: string; text: string; effects: readonly (readonly [Effect, number, number])[] }
> = {
  react: {
    name: "REACT COMPONENT",
    text: "SKILLS RE-RENDER SOONER, THE BUNDLE IS HEAVY",
    effects: [
      ["rate", 0.75, 0.6],
      ["speed", 0.85, 0.7],
    ],
  },
  html: {
    name: "HTML PAGE",
    text: "SKILLS FILL THE PAGE, INPUT IS NOT SANITIZED",
    effects: [
      ["area", 1.4, 1.8],
      ["taken", 1.5, 2],
    ],
  },
  diagram: {
    name: "DIAGRAM",
    text: "EVERY ARROW HITS HARDER, DRAWING IT COSTS TOKENS",
    effects: [
      ["damage", 1.4, 1.8],
      ["xp", 0.75, 0.5],
    ],
  },
};

/** The artifacts a run owns, in the order they were taken, and what they multiply together. */
export class Artifacts {
  readonly owned: ArtifactId[] = [];
  /** The owned one that went wild. */
  wild: ArtifactId | undefined;
  readonly factors: Record<Effect, number> = { damage: 1, area: 1, rate: 1, speed: 1, taken: 1, xp: 1 };

  /** What taking `id` multiplies now: an owned one goes from its mild to its wild values. */
  gains(id: ArtifactId) {
    const owned = this.owned.includes(id);
    return ARTIFACTS[id].effects.map(([effect, mild, wild]) => [effect, owned ? wild / mild : mild] as const);
  }

  /** Takes `id` for the rest of the run; an owned one goes wild. */
  take(id: ArtifactId) {
    for (const [effect, factor] of this.gains(id)) this.factors[effect] *= factor;
    if (this.owned.includes(id)) this.wild = id;
    else this.owned.push(id);
  }
}
