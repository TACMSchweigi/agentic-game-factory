const asked = import.meta.env.DEV ? new URLSearchParams(location.search).get("practice") : null;

/**
 * The dev server's `?practice`: no enemies, and the build site opens at once; `?practice=wild` opens the wild one, with
 * an artifact to upgrade. A built game drops it, as a run without enemies would earn merged PRs for nothing.
 */
export const PRACTICE = asked === "wild" ? "wild" : asked === null ? undefined : "mild";
