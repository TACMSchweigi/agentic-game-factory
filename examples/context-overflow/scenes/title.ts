import Phaser from "phaser";
import { bake } from "../design/art";
import { BACK, CONFIRM, MOVES, onKey, SIDEWAYS } from "../systems/keys";
import { music } from "../systems/music";
import { loadSave } from "../systems/save";
import { changeSetting, settings } from "../systems/settings";
import { applyVolumes, isMuted, sfx, toggleMute } from "../systems/sound";
import { UiLayer } from "../ui/layer";
import { SETTING_ROWS, SettingsPanel } from "../ui/settings";
import { MENU, TitlePanel } from "../ui/title";
import { VimFrame } from "../ui/vim";
import { RulesScreen } from "./rules";

const BLINK_MS = 530;

/** The start screen: the title's menu, and the settings and rules it opens. */
export class TitleScene extends Phaser.Scene {
  state: "title" | "rules" | "settings" = "title";
  private menu = 0;
  private row = 0;
  private frame!: VimFrame;
  private title!: TitlePanel;
  private settings!: SettingsPanel;
  private rules!: RulesScreen;

  constructor() {
    super("title");
  }

  create() {
    bake(this);
    const layer = new UiLayer(this);
    this.frame = new VimFrame(this, layer);
    this.title = new TitlePanel(this, layer);
    this.settings = new SettingsPanel(this, layer);
    this.rules = new RulesScreen(this, layer);
    this.menu = 0;
    this.state = "title";
    this.draw();
    music.rewind();
    onKey(this, "keydown", (event) => this.key(event));
    // The browser enters and leaves fullscreen on its own time, on Esc too.
    const redraw = () => this.draw();
    const { ENTER_FULLSCREEN, LEAVE_FULLSCREEN } = Phaser.Scale.Events;
    this.scale.on(ENTER_FULLSCREEN, redraw).on(LEAVE_FULLSCREEN, redraw);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () =>
      this.scale.off(ENTER_FULLSCREEN, redraw).off(LEAVE_FULLSCREEN, redraw),
    );
  }

  update(time: number) {
    music.play(true);
    const on = Math.floor(time / BLINK_MS) % 2 === 0;
    this.frame.blink(on);
    this.title.blink(on);
  }

  private key({ code, repeat }: KeyboardEvent) {
    if (repeat && !(code in SIDEWAYS) && !(code in MOVES)) return;
    if (code === "KeyM") toggleMute();
    else if (this.state === "title") this.titleKey(code);
    else if (BACK.has(code)) {
      if (this.state === "rules") this.rules.close();
      this.state = "title";
    } else if (this.state === "settings") this.settingsKey(code);
    else if (code === "KeyR") this.scene.start("run");
    else this.rules.key(code);
    this.draw();
  }

  private titleKey(code: string) {
    if (code in MOVES) this.menu = Phaser.Math.Wrap(this.menu + MOVES[code], 0, MENU.length);
    if (!CONFIRM.has(code)) return;
    const picked = MENU[this.menu];
    if (picked === "start") return void this.scene.start("run");
    this.state = picked;
    if (picked === "rules") this.rules.open(loadSave());
  }

  private settingsKey(code: string) {
    if (code in MOVES) this.row = Phaser.Math.Wrap(this.row + MOVES[code], 0, SETTING_ROWS.length);
    const id = SETTING_ROWS[this.row];
    const on = id === "fullscreen" ? this.scale.isFullscreen : settings[id];
    // Enter flips a switch; a volume has no other side.
    const step = SIDEWAYS[code] ?? (CONFIRM.has(code) && typeof on === "boolean" ? (on ? -1 : 1) : undefined);
    if (!step) return;
    if (id !== "fullscreen") changeSetting(id, step);
    else if (step > 0) this.scale.startFullscreen();
    else if (on) this.scale.stopFullscreen();
    applyVolumes();
    if (id === "sound") sfx.slot();
  }

  private draw() {
    const muted = isMuted() ? " [muted]" : "";
    if (this.state === "settings") {
      this.title.hide();
      this.settings.show(settings, this.scale.isFullscreen, this.row, this.frame, muted);
    } else {
      this.settings.hide();
      this.title.show(this.menu);
      this.frame.show(0, `[No Name]${muted}`, "0,0-1  All", `:${MENU[this.menu]}`);
    }
  }
}
