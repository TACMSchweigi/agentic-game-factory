const KINDS = ["mild", "wild", "soe", "oom"] as const;

const asked = import.meta.env.DEV ? new URLSearchParams(location.search).get("practice") : null;

/**
 * The dev server's `?practice`: no enemies, and the build site opens at once; `?practice=wild` opens the wild one, with
 * an artifact to upgrade; `?practice=soe` and `?practice=oom` send only that elite, again and again. A built game drops
 * it, as such a run would earn merged PRs for nothing.
 */
export const PRACTICE = asked === null ? undefined : (KINDS.find((kind) => kind === asked) ?? "mild");
/** The elite to practise against. */
export const PRACTICE_ELITE = PRACTICE === "soe" || PRACTICE === "oom" ? PRACTICE : undefined;
