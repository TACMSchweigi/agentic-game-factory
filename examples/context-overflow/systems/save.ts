import { parseSave, type Save } from "../domain/prs";

export const SAVE_KEY = "context-overflow-save";

/** The save in localStorage; blocked storage (private mode, sandboxed iframe) starts fresh. */
export function loadSave(): Save {
  try {
    return parseSave(localStorage.getItem(SAVE_KEY));
  } catch {
    return { prs: 0 };
  }
}

/** Adds `prs` to the saved total; the new total, which lasts only until a reload where storage is blocked. */
export function addPrs(prs: number) {
  const save = loadSave();
  save.prs += prs;
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(save));
  } catch {
    // storage blocked: the total is shown, not kept
  }
  return save.prs;
}
