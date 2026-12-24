import "@fontsource/press-start-2p/latin-400.css";
import Phaser from "phaser";
import { COLOR, SCREEN_H, SCREEN_W } from "./design/tokens";
import { PRACTISING } from "./systems/practice";
import { RunScene } from "./scenes/run";
import { TitleScene } from "./scenes/title";

await document.fonts.load('8px "Press Start 2P"');

const game = new Phaser.Game({
  type: Phaser.AUTO,
  width: SCREEN_W,
  height: SCREEN_H,
  parent: "screen", // not "game": an element id becomes a window global and would shadow window.game while booting
  backgroundColor: COLOR.ide,
  render: { smoothPixelArt: true, roundPixels: true },
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
    fullscreenTarget: "screen",
  },
  audio: { noAudio: true },
  scene: PRACTISING ? [RunScene, TitleScene] : [TitleScene, RunScene],
});

const scene = () => game.scene.getScene("run") as RunScene;
Object.defineProperties(game, {
  // Before the first run and after leaving one, the title's.
  state: {
    get: () =>
      game.scene.isActive("run") ? scene().state : (game.scene.getScene("title") as TitleScene | null)?.state,
  },
  player: { get: () => scene().hakui.sprite },
  kills: { get: () => scene().run.kills },
  run: { get: scene },
});
Object.assign(window, { game });
