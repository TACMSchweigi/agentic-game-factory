import type Phaser from "phaser";
import { SHARP } from "../design/art";
import { HEIGHT, WIDTH } from "../design/tokens";
import { type Blocks, CELL } from "../domain/blocks";

// Enough cells to cover the view wherever it lies on the grid.
const COLS = Math.ceil(WIDTH / CELL.w) + 1;
const ROWS = Math.ceil(HEIGHT / CELL.h) + 1;

/** Shows the blocks of code in the cells under the view: one sprite per cell, laid out again when the view enters new cells or
 * a build site clears some. */
export class BlockSprites {
  readonly sprites: Phaser.GameObjects.Image[] = [];
  private readonly blocks: Blocks;
  private col = NaN;
  private row = NaN;
  private clearing: Blocks["clearing"];

  constructor(scene: Phaser.Scene, blocks: Blocks) {
    this.blocks = blocks;
    for (let i = 0; i < COLS * ROWS; i++)
      this.sprites.push(
        scene.add.image(0, 0, "block-0").setOrigin(0).setScale(SHARP).setDepth(2).setVisible(false),
      );
  }

  /** Covers the view centred on x, y. */
  follow(x: number, y: number) {
    const col = Math.floor((x - WIDTH / 2) / CELL.w);
    const row = Math.floor((y - HEIGHT / 2) / CELL.h);
    const { clearing } = this.blocks;
    if (col === this.col && row === this.row && clearing === this.clearing) return;
    this.clearing = clearing;
    this.col = col;
    this.row = row;
    for (let i = 0; i < this.sprites.length; i++) {
      const block = this.blocks.at((col + (i % COLS)) * CELL.w, (row + Math.floor(i / COLS)) * CELL.h);
      const sprite = this.sprites[i].setVisible(!!block);
      if (block) sprite.setTexture(`block-${block.code}`).setPosition(block.x, block.y);
    }
  }
}
