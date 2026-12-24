import type Phaser from "phaser";

// A 1920x1080 canvas scaled to fit the screen; the world and the HUD sit on a 960x540 art grid at 2 screen
// pixels per art pixel, as in the example, so a swarm has room on screen.
export const SCREEN_W = 1920;
export const SCREEN_H = 1080;
export const WIDTH = 960;
export const HEIGHT = 540;
export const ZOOM = SCREEN_W / WIDTH;

// The palette from GAME.md, as CSS colours; TINT holds the same colours as the numbers Phaser tints with.
export const COLOR = {
  ide: "#1e1f22",
  // The floor's code: legible when looked at, and still far darker than anything that stands on it.
  code: "#42454b",
  // Cards, reels and the empty part of the HUD's bars.
  panel: "#2b2d30",
  hakui: "#d9774b",
  hakuiLight: "#e8956c",
  hakuiDark: "#a9532f",
  outline: "#121315",
  error: "#e05555",
  token: "#5382a1",
  text: "#bcbec4",
  // A value a pick raises, in the IDE's string green; the value it replaces shows in error red.
  up: "#6aab73",
  // Effect textures are white and grey so the skills can tint them; the blast keeps its own fire colours.
  white: "#ffffff",
  pale: "#cfd2d8",
  dim: "#8c8f96",
  flash: "#fff6d5",
  spark: "#ffd25a",
  ember: "#8a3030",
  errorLight: "#f08a80",
  errorDark: "#b23c3c",
  steel: "#5d626b",
  violet: "#9a6fd8",
  violetLight: "#c9aef2",
  violetDark: "#5c3f8f",
};
export const TINT = Object.fromEntries(
  Object.entries(COLOR).map(([name, hex]) => [name, parseInt(hex.slice(1), 16)]),
) as Record<keyof typeof COLOR, number>;

export const TEXT: Phaser.Types.GameObjects.Text.TextStyle = {
  fontFamily: '"Press Start 2P"',
  fontSize: "8px",
  color: COLOR.text,
};
