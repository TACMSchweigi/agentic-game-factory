/**
 * The dev server's `?practice`: no enemies, and the build site opens at once. A built game drops it, as a run without
 * enemies would earn merged PRs for nothing.
 */
export const PRACTICE = import.meta.env.DEV && new URLSearchParams(location.search).has("practice");
