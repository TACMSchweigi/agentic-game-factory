import { freshSave, parseSave, type Save } from "../domain/prs";
import { buy, type RuleId } from "../domain/rules";

export const SAVE_KEY = "context-overflow-save";

/** The save in localStorage; blocked storage (private mode, sandboxed iframe) starts fresh. */
export function loadSave(): Save {
  try {
    return parseSave(localStorage.getItem(SAVE_KEY));
  } catch {
    return freshSave();
  }
}

function store(save: Save) {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(save));
  } catch {
    // storage blocked: the save lasts only until a reload
  }
  return save;
}

/** Adds `prs` to the saved total; the new save, which lasts only until a reload where storage is blocked. */
export function addPrs(prs: number) {
  const save = loadSave();
  save.prs += prs;
  return store(save);
}

/** Buys the next rank of rule file `id` with `save`'s PRs and stores it; `save`, unchanged when it could not. */
export function buyRule(save: Save, id: RuleId) {
  return buy(save, id) ? store(save) : save;
}
