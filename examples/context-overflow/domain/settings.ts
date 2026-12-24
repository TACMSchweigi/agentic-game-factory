/** What the player sets once for every run. The volumes go from 0 to MAX_VOLUME, which is as loud as each sound was made. */
export type Settings = {
  sound: number;
  music: number;
  /** Bright flashes at full strength. */
  flashes: boolean;
  shake: boolean;
  /** Damage numbers over hit enemies. */
  numbers: boolean;
  /** Pause when the window loses focus. */
  autopause: boolean;
};
export type SettingId = keyof Settings;

export const MAX_VOLUME = 10;
export const DEFAULTS: Readonly<Settings> = {
  sound: MAX_VOLUME,
  music: MAX_VOLUME,
  flashes: true,
  shake: true,
  numbers: true,
  autopause: true,
};
const IDS = Object.keys(DEFAULTS) as SettingId[];

const isVolume = (value: unknown) =>
  typeof value === "number" && Number.isInteger(value) && value >= 0 && value <= MAX_VOLUME;

/** The settings in `text`; each one missing or out of range takes its default. */
export function parseSettings(text: string | null): Settings {
  let saved: Partial<Record<SettingId, unknown>> | null = null;
  try {
    saved = JSON.parse(text ?? "null") as typeof saved;
  } catch {
    // corrupt: the defaults
  }
  const valid = IDS.filter((id) =>
    typeof DEFAULTS[id] === "number" ? isVolume(saved?.[id]) : typeof saved?.[id] === "boolean",
  );
  return { ...DEFAULTS, ...Object.fromEntries(valid.map((id) => [id, saved?.[id]])) };
}

/** `settings` with `id` one step up or down: a volume louder or quieter, a switch on or off. */
export function change(settings: Readonly<Settings>, id: SettingId, step: 1 | -1): Settings {
  const value = settings[id];
  const next = typeof value === "number" ? Math.min(MAX_VOLUME, Math.max(0, value + step)) : step > 0;
  return { ...settings, [id]: next };
}
