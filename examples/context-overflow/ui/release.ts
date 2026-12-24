import type Phaser from "phaser";
import { COLOR, HEIGHT, TEXT, TINT, WIDTH } from "../design/tokens";
import type { Release } from "../domain/drops";
import { type ChoiceId, isSkill, SKILL_IDS, SKILLS, UPGRADE_IDS, UPGRADES } from "../domain/skills";
import { CONFIRM, onKey } from "../systems/keys";
import { flashStrength } from "../systems/settings";
import { rect } from "./hud/parts";
import type { UiLayer } from "./layer";
import { Sparks } from "./release/sparks";

const DEPTH = 220;
const CX = WIDTH / 2;
const CHEST_Y = 370;
const CHEST_SCALE = 5;
// The timeline, ms since the chest appeared: it shakes and hops, bursts open, then the reels stop one by one.
const SHAKE_MS = 1000;
const FIRST_STOP_MS = SHAKE_MS + 900;
const STOP_STEP_MS = 550;
const DONE_AFTER_MS = 350;
const FLASH_MS = 300;
const RAYS_GROW_MS = 350;
// The rays reach 144 px from the chest, short of the reels and their labels.
const RAYS_SCALE = 3;
// A spinning reel swaps its icon every SPIN_MS, up to 4 times slower over its last SLOW_MS, like a slot machine.
const SPIN_MS = 55;
const SLOW_MS = 600;
const POP_MS = 220;
const REEL = 64;
const REEL_GAP = 40;
const REEL_Y = 130;
const ICONS = [...SKILL_IDS, ...UPGRADE_IDS].map((id) => `icon-${id}`);
const RARITY: Record<string, keyof typeof COLOR> = { PATCH: "up", MINOR: "token", MAJOR: "spark" };

type Reel = {
  plate: Phaser.GameObjects.Image;
  icon: Phaser.GameObjects.Image;
  label: Phaser.GameObjects.Text;
  swapAt: number;
  frame: number;
  landed: boolean;
};

type Shown = Phaser.GameObjects.GameObject & Phaser.GameObjects.Components.Visible;

/**
 * A RELEASE chest opening: the chest shakes and bursts open in light and sparks, its rarity's banner pops, and one reel
 * per upgrade spins through the icons and lands on what `grant` gave. Enter skips ahead, and closes it once `done`.
 */
export class ReleasePanel {
  /** True once every reel has landed. */
  done = false;
  private readonly grant: () => ChoiceId;
  private readonly onClose: () => void;
  private readonly objects: Shown[] = [];
  private readonly flash: Phaser.GameObjects.Image;
  private readonly rays: Phaser.GameObjects.Image;
  private readonly chest: Phaser.GameObjects.Image;
  private readonly banner: Phaser.GameObjects.Text;
  private readonly hint: Phaser.GameObjects.Text;
  private readonly reels: Reel[] = [];
  /** What each reel landed on, for the tooltip; undefined while it spins. */
  private readonly ids: (ChoiceId | undefined)[] = [undefined, undefined, undefined];
  private readonly sparks: Sparks;
  private upgrades = 0;
  private t = 0;
  private opened = false;
  private shown = false;

  constructor(scene: Phaser.Scene, layer: UiLayer, grant: () => ChoiceId, onClose: () => void) {
    this.grant = grant;
    this.onClose = onClose;
    this.add(
      rect(scene, layer, { x: 0, y: 0, w: WIDTH, h: HEIGHT, tint: TINT.ide, depth: DEPTH, alpha: 0.85 }),
    );
    this.rays = this.add(
      layer.ui(
        scene.add
          .image(CX, CHEST_Y, "rays")
          .setDepth(DEPTH + 1)
          .setAlpha(0.4),
      ),
    );
    this.chest = this.add(layer.ui(scene.add.image(CX, CHEST_Y, "chest", 0).setDepth(DEPTH + 2)));
    this.banner = this.add(
      layer.ui(
        scene.add
          .text(CX, 50, " ", TEXT)
          .setOrigin(0.5)
          .setDepth(DEPTH + 4),
      ),
    );
    this.hint = this.add(
      layer.ui(
        scene.add
          .text(CX, 480, "ENTER TO CONTINUE", TEXT)
          .setOrigin(0.5)
          .setDepth(DEPTH + 4),
      ),
    );
    for (let k = 0; k < 3; k++) this.reels.push(this.reel(scene, layer));
    this.sparks = new Sparks(scene, layer, DEPTH + 5);
    this.flash = this.add(
      rect(scene, layer, { x: 0, y: 0, w: WIDTH, h: HEIGHT, tint: TINT.white, depth: DEPTH + 6 }),
    );
    this.setVisible(false);
    onKey(scene, "keydown", (event) => this.key(event));
  }

  /** Starts the opening of a chest of `release`'s rarity. */
  show(release: Release) {
    this.upgrades = release.upgrades;
    this.t = 0;
    this.opened = false;
    this.done = false;
    this.setVisible(true);
    this.chest.setFrame(0).setScale(CHEST_SCALE).setPosition(CX, CHEST_Y);
    this.rays.setVisible(false).setTint(TINT[RARITY[release.name]]);
    this.banner.setText(`${release.name} RELEASE!`).setColor(COLOR[RARITY[release.name]]).setVisible(false);
    this.hint.setVisible(false);
    this.flash.setVisible(false);
    const left = CX - (release.upgrades * REEL + (release.upgrades - 1) * REEL_GAP) / 2;
    this.reels.forEach((reel, k) => {
      const x = left + k * (REEL + REEL_GAP);
      reel.plate.setPosition(x, REEL_Y).setVisible(false);
      reel.icon.setPosition(x + REEL / 2, REEL_Y + REEL / 2).setVisible(false);
      reel.label.setPosition(x + REEL / 2, REEL_Y + REEL + 10).setVisible(false);
      reel.landed = k >= release.upgrades;
      this.ids[k] = undefined;
      reel.swapAt = 0;
    });
  }

  update(ms: number) {
    if (!this.shown) return;
    this.t += ms;
    this.sparks.update(ms);
    if (!this.opened) {
      this.shake();
      if (this.t >= SHAKE_MS) this.open();
      return;
    }
    const since = this.t - SHAKE_MS;
    this.chest.y = CHEST_Y + Math.sin(this.t / 250) * 3;
    this.rays.setScale(RAYS_SCALE * Math.min(1, since / RAYS_GROW_MS)).setRotation(this.t / 1500);
    this.flash.setAlpha(Math.max(0, 1 - since / FLASH_MS) * 0.8 * flashStrength());
    this.banner.setScale(2 + 2 * Math.max(0, 1 - since / POP_MS));
    for (let k = 0; k < this.upgrades; k++) this.spin(k);
    const doneAt = FIRST_STOP_MS + (this.upgrades - 1) * STOP_STEP_MS + DONE_AFTER_MS;
    if (!this.done && this.t >= doneAt) this.done = true;
    this.hint.setVisible(this.done && Math.floor(this.t / 400) % 2 === 0);
  }

  hide() {
    this.setVisible(false);
    this.sparks.clear();
  }

  private shake() {
    const grow = this.t / SHAKE_MS;
    this.chest.x = CX + Math.sin(this.t / 18) * 4 * grow;
    this.chest.y = CHEST_Y - Math.abs(Math.sin((this.t * Math.PI) / 330)) * 14 * grow;
  }

  private open() {
    this.opened = true;
    this.chest.setFrame(1).setPosition(CX, CHEST_Y);
    this.rays.setVisible(true).setScale(0);
    this.flash.setVisible(true);
    this.banner.setVisible(true);
    for (let k = 0; k < this.upgrades; k++) {
      this.reels[k].plate.setVisible(true);
      this.reels[k].icon.setVisible(true).setScale(3);
    }
    this.sparks.burst(CX, CHEST_Y - 20, 30 + 20 * this.upgrades, 420);
  }

  private spin(k: number) {
    const reel = this.reels[k];
    const stop = FIRST_STOP_MS + k * STOP_STEP_MS;
    if (reel.landed) {
      reel.icon.setScale(3 + 2 * Math.max(0, 1 - (this.t - stop) / POP_MS));
      return;
    }
    if (this.t >= stop) return this.land(reel, k);
    if (this.t < reel.swapAt) return;
    const slow = Math.max(0, 1 - (stop - this.t) / SLOW_MS);
    reel.swapAt = this.t + SPIN_MS * (1 + 3 * slow);
    reel.frame = (reel.frame + 1) % ICONS.length;
    reel.icon.setTexture(ICONS[reel.frame]);
  }

  /** The reward of the landed reel whose plate covers x, y on the UI grid, if any. */
  at(x: number, y: number) {
    for (let k = 0; k < this.upgrades; k++) {
      const { plate } = this.reels[k];
      if (x >= plate.x && x < plate.x + REEL && y >= plate.y && y < plate.y + REEL) return this.ids[k];
    }
    return undefined;
  }

  private land(reel: Reel, k: number) {
    const id = this.grant();
    this.ids[k] = id;
    reel.landed = true;
    reel.icon.setTexture(`icon-${id}`);
    reel.label.setText(isSkill(id) ? SKILLS[id].name : UPGRADES[id].name).setVisible(true);
    this.sparks.burst(reel.icon.x, reel.icon.y, 16, 260);
  }

  private key(event: KeyboardEvent) {
    if (!this.shown || event.repeat || !CONFIRM.has(event.code)) return;
    if (this.done) return this.onClose();
    if (!this.opened) this.t = SHAKE_MS;
    else this.t = Math.max(this.t, FIRST_STOP_MS + (this.upgrades - 1) * STOP_STEP_MS);
  }

  private reel(scene: Phaser.Scene, layer: UiLayer): Reel {
    return {
      plate: this.add(
        rect(scene, layer, { x: 0, y: 0, w: REEL, h: REEL, tint: TINT.panel, depth: DEPTH + 2 }),
      ),
      icon: this.add(layer.ui(scene.add.image(0, 0, ICONS[0]).setDepth(DEPTH + 3))),
      label: this.add(
        layer.ui(
          scene.add
            .text(0, 0, " ", TEXT)
            .setOrigin(0.5, 0)
            .setDepth(DEPTH + 3),
        ),
      ),
      swapAt: 0,
      frame: 0,
      landed: true,
    };
  }

  private setVisible(visible: boolean) {
    this.shown = visible;
    for (const obj of this.objects) obj.setVisible(visible);
  }

  private add<T extends Shown>(obj: T): T {
    this.objects.push(obj);
    return obj;
  }
}
