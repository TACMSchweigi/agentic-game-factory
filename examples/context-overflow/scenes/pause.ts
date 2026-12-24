import Phaser from "phaser";
import { onKey } from "../systems/keys";
import { settings } from "../systems/settings";
import type { UiLayer } from "../ui/layer";
import { pausedText } from "../ui/paused";

/**
 * Lets the player pause the run: Esc or P pause it and go on, T ends a paused one. Losing the focus pauses too, and so
 * does leaving fullscreen, since browsers take the Esc that does it for themselves.
 */
export function addPause(
  scene: Phaser.Scene & { readonly state: string },
  layer: UiLayer,
  onPause: (paused: boolean) => void,
  onEnd: () => void,
) {
  const text = pausedText(scene, layer);
  const set = (paused: boolean) => {
    text.setVisible(paused);
    onPause(paused);
  };
  const pause = () => {
    if (scene.state === "running") set(true);
  };
  const toggle = ({ repeat }: KeyboardEvent) => {
    if (repeat) return;
    if (scene.state === "paused") set(false);
    else pause();
  };
  onKey(scene, "keydown-ESC", toggle);
  onKey(scene, "keydown-P", toggle);
  onKey(scene, "keydown-T", (event) => {
    if (scene.state !== "paused") return;
    // The summary this opens has a T of its own.
    event.stopImmediatePropagation();
    set(false);
    onEnd();
  });
  const blur = () => {
    if (settings.autopause) pause();
  };
  const { BLUR } = Phaser.Core.Events;
  const { LEAVE_FULLSCREEN } = Phaser.Scale.Events;
  scene.game.events.on(BLUR, blur);
  scene.scale.on(LEAVE_FULLSCREEN, pause);
  scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
    scene.game.events.off(BLUR, blur);
    scene.scale.off(LEAVE_FULLSCREEN, pause);
  });
}
