import Phaser from "phaser";
import { crisp } from "../design/text";
import { HEIGHT, WIDTH, ZOOM } from "../design/tokens";

/**
 * A second camera draws the HUD and the panels on a fixed 960x540 grid, so the world camera's scroll never moves
 * them. Every object starts on the world camera only; ui() moves one over. Every text is drawn 1-bit (see crisp).
 * Create it before any other object of the scene.
 */
export class UiLayer {
  private readonly scene: Phaser.Scene;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
    const uiCam = scene.cameras.add(0, 0, scene.scale.width, scene.scale.height).setZoom(ZOOM);
    uiCam.centerOn(WIDTH / 2, HEIGHT / 2);
    const worldOnly = (obj: Phaser.GameObjects.GameObject) => {
      uiCam.ignore(obj);
      if (obj instanceof Phaser.GameObjects.Text) crisp(obj);
    };
    scene.events.on(Phaser.Scenes.Events.ADDED_TO_SCENE, worldOnly);
    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      scene.events.off(Phaser.Scenes.Events.ADDED_TO_SCENE, worldOnly);
      scene.cameras.remove(uiCam);
    });
  }

  /** Puts a screen-fixed object on the UI camera, children included. */
  ui<T extends Phaser.GameObjects.GameObject>(obj: T): T {
    obj.cameraFilter = this.scene.cameras.main.id;
    if (obj instanceof Phaser.GameObjects.Container) for (const child of obj.list) this.ui(child);
    return obj;
  }
}
