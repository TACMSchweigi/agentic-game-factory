import type Phaser from "phaser";
import { change, parseSettings, type SettingId, type Settings } from "../domain/settings";

export const SETTINGS_KEY = "context-overflow-settings";

/** The settings in force, read wherever they apply. */
export const settings: Settings = (() => {
  try {
    return parseSettings(localStorage.getItem(SETTINGS_KEY));
  } catch {
    return parseSettings(null); // storage blocked (private mode, sandboxed iframe)
  }
})();

/** Moves setting `id` one step and saves it. */
export function changeSetting(id: SettingId, step: 1 | -1) {
  const next = change(settings, id, step);
  if (next[id] === settings[id]) return;
  Object.assign(settings, next);
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // storage blocked: the change lasts until the page reloads
  }
}

/** The strength of a bright flash, 0 to 1. */
export const flashStrength = () => (settings.flashes ? 1 : 0.25);

/** Shakes `camera` for `ms`, unless the player switched that off. */
export function shake(camera: Phaser.Cameras.Scene2D.Camera, ms: number, strength: number) {
  if (settings.shake) camera.shake(ms, strength);
}
