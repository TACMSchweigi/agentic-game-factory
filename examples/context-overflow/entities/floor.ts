import type Phaser from "phaser";
import { SHARP, TILE } from "../design/art";
import { HEIGHT, WIDTH } from "../design/tokens";
import type { Blocks } from "../domain/blocks";
import { BlockSprites } from "./blocks";

/**
 * The endless floor: one tiled sprite a tile larger than the view each way, moved in whole tiles to stay under the
 * camera, so its tiles stay put in the world while Hakui walks over them, and the blocks of code standing on it.
 */
export class Floor {
  private readonly sprite: Phaser.GameObjects.TileSprite;
  private readonly blocks: BlockSprites;

  constructor(scene: Phaser.Scene, blocks: Blocks) {
    this.blocks = new BlockSprites(scene, blocks);
    this.sprite = scene.add
      .tileSprite(0, 0, WIDTH + TILE.width, HEIGHT + TILE.height, "floor")
      .setTileScale(SHARP)
      .setOrigin(0)
      .setDepth(-10);
  }

  /** Covers the view centred on x, y. */
  follow(x: number, y: number) {
    this.blocks.follow(x, y);
    this.sprite.setPosition(
      Math.floor((x - WIDTH / 2) / TILE.width) * TILE.width,
      Math.floor((y - HEIGHT / 2) / TILE.height) * TILE.height,
    );
  }
}
