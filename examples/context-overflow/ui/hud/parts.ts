import type Phaser from "phaser";
import { TEXT } from "../../design/tokens";
import type { UiLayer } from "../layer";

export type RectSpec = {
  x: number;
  y: number;
  w: number;
  h: number;
  tint: number;
  depth: number;
  alpha?: number;
};

/** A flat screen-fixed rectangle: the 1x1 "pixel" texture tinted and scaled, top-left at x, y. */
export function rect(scene: Phaser.Scene, layer: UiLayer, spec: RectSpec) {
  const { x, y, w, h, tint, depth, alpha = 1 } = spec;
  return layer.ui(
    scene.add
      .image(x, y, "pixel")
      .setOrigin(0, 0)
      .setScale(w, h)
      .setTint(tint)
      .setAlpha(alpha)
      .setDepth(depth),
  );
}

/** A screen-fixed text in the HUD font, top-left at x, y. */
export function label(scene: Phaser.Scene, layer: UiLayer, x: number, y: number, depth: number) {
  return layer.ui(scene.add.text(x, y, " ", TEXT).setDepth(depth));
}

/** Colours `text` only where that changes it: Phaser draws and uploads the whole text again on every setColor. */
export function recolor(text: Phaser.GameObjects.Text, color: string) {
  if (text.style.color !== color) text.setColor(color);
}

/** Seconds as MM:SS, the survival timer's format. */
export function clock(seconds: number) {
  const whole = Math.max(0, Math.floor(seconds));
  const minutes = String(Math.floor(whole / 60)).padStart(2, "0");
  return `${minutes}:${String(whole % 60).padStart(2, "0")}`;
}
