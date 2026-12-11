import type Phaser from "phaser";

/** The keys that confirm a choice on a panel. */
export const CONFIRM = new Set(["Enter", "NumpadEnter", "Space"]);

/**
 * Listens for a key event on the scene's keyboard, taking each event once. Phaser 4.2.1 runs the frame's whole queue
 * of key events again on every new one and skips only a copy of the event just before: a pick key pressed with an arrow
 * key in the same frame would pick a level-up card twice.
 */
export function onKey(scene: Phaser.Scene, name: string, handler: (event: KeyboardEvent) => void) {
  const seen = new WeakSet<KeyboardEvent>();
  scene.input.keyboard!.on(name, (event: KeyboardEvent) => {
    if (seen.has(event)) return;
    seen.add(event);
    handler(event);
  });
}
