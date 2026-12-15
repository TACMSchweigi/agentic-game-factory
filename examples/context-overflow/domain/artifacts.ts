// What a build site's successful build offers: a strong bonus with a drawback, for the rest of the run.
export type ArtifactId = "react" | "html" | "diagram";
/** What an artifact multiplies; `taken` is the damage Hakui takes. */
export type Effect = "damage" | "area" | "rate" | "speed" | "taken" | "xp";

export const ARTIFACT_IDS: readonly ArtifactId[] = ["react", "html", "diagram"];

/** `effects`: the bonus, then the drawback, each a factor on what the run has by then. */
export const ARTIFACTS: Record<
  ArtifactId,
  { name: string; text: string; effects: readonly (readonly [Effect, number])[] }
> = {
  react: {
    name: "REACT COMPONENT",
    text: "SKILLS RE-RENDER SOONER, THE BUNDLE IS HEAVY",
    effects: [
      ["rate", 0.75],
      ["speed", 0.85],
    ],
  },
  html: {
    name: "HTML PAGE",
    text: "SKILLS FILL THE PAGE, INPUT IS NOT SANITIZED",
    effects: [
      ["area", 1.4],
      ["taken", 1.5],
    ],
  },
  diagram: {
    name: "DIAGRAM",
    text: "EVERY ARROW HITS HARDER, DRAWING IT COSTS TOKENS",
    effects: [
      ["damage", 1.4],
      ["xp", 0.75],
    ],
  },
};
