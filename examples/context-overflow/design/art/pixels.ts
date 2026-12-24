import type Phaser from "phaser";
import { COLOR, ZOOM } from "../tokens";

// The characters of every character grid, one art pixel each.
export const PALETTE: Record<string, string> = {
  o: COLOR.outline,
  t: COLOR.hakui,
  T: COLOR.hakuiLight,
  d: COLOR.hakuiDark,
  e: COLOR.ide,
  c: COLOR.text,
  b: COLOR.token,
  w: COLOR.white,
  p: COLOR.pale,
  m: COLOR.dim,
  s: COLOR.steel,
  r: COLOR.error,
  R: COLOR.errorLight,
  x: COLOR.errorDark,
  k: COLOR.ember,
  v: COLOR.violet,
  V: COLOR.violetLight,
  u: COLOR.violetDark,
  y: COLOR.spark,
  f: COLOR.flash,
};

/** Creates a canvas texture, or returns undefined when `key` exists, so every bake runs once per game. */
export function canvas(scene: Phaser.Scene, key: string, width: number, height: number) {
  if (scene.textures.exists(key)) return undefined;
  return scene.textures.createCanvas(key, width, height) ?? undefined;
}

/**
 * A canvas texture with one texel per screen pixel, for code to read. Its context still draws in art px; show it at
 * scale SHARP.
 */
export function sharpCanvas(scene: Phaser.Scene, key: string, width: number, height: number) {
  const texture = canvas(scene, key, width * ZOOM, height * ZOOM);
  texture?.getContext().scale(ZOOM, ZOOM);
  return texture;
}
export const SHARP = 1 / ZOOM;

/** A 1-bit sprite in memory: one colour or nothing per art pixel, painted at boot and drawn with fillRect. */
export class Pixels {
  readonly width: number;
  readonly height: number;
  private readonly cells: string[];

  constructor(width: number, height: number) {
    this.width = width;
    this.height = height;
    this.cells = Array.from({ length: width * height }, () => "");
  }

  set(x: number, y: number, color: string) {
    if (x < 0 || y < 0 || x >= this.width || y >= this.height) return;
    this.cells[y * this.width + x] = color;
  }

  get(x: number, y: number) {
    if (x < 0 || y < 0 || x >= this.width || y >= this.height) return "";
    return this.cells[y * this.width + x];
  }

  rect(x: number, y: number, width: number, height: number, color: string) {
    for (let row = y; row < y + height; row++)
      for (let col = x; col < x + width; col++) this.set(col, row, color);
  }

  /** Paints a character grid (see PALETTE) with its top left at x, y; "." stays as it was. */
  rows(rows: readonly string[], x = 0, y = 0) {
    rows.forEach((row, dy) =>
      Array.from(row).forEach((char, dx) => {
        if (PALETTE[char]) this.set(x + dx, y + dy, PALETTE[char]);
      }),
    );
  }

  /** Calls paint with every pixel's centre relative to cx, cy; the colour it returns, if any, is set. */
  each(cx: number, cy: number, paint: (dx: number, dy: number) => string | undefined) {
    for (let y = 0; y < this.height; y++)
      for (let x = 0; x < this.width; x++) {
        const color = paint(x + 0.5 - cx, y + 0.5 - cy);
        if (color) this.set(x, y, color);
      }
    return this;
  }

  /** Rings every painted shape with `color` on the empty pixels beside it (up, down, left, right). */
  outline(color: string) {
    const ring: number[] = [];
    for (let y = 0; y < this.height; y++)
      for (let x = 0; x < this.width; x++)
        if (
          !this.get(x, y) &&
          (this.get(x - 1, y) || this.get(x + 1, y) || this.get(x, y - 1) || this.get(x, y + 1))
        )
          ring.push(x, y);
    for (let i = 0; i < ring.length; i += 2) this.set(ring[i], ring[i + 1], color);
    return this;
  }

  draw(ctx: CanvasRenderingContext2D, x = 0, y = 0) {
    for (let row = 0; row < this.height; row++)
      for (let col = 0; col < this.width; col++) {
        const color = this.get(col, row);
        if (!color) continue;
        ctx.fillStyle = color;
        ctx.fillRect(x + col, y + row, 1, 1);
      }
  }
}

/** A character grid as Pixels of its own size. */
export function grid(rows: readonly string[]) {
  const sprite = new Pixels(rows[0].length, rows.length);
  sprite.rows(rows);
  return sprite;
}

/** Bakes equal-sized Pixels side by side into one texture, frame i at x = i * width. */
export function frames(scene: Phaser.Scene, key: string, sprites: readonly Pixels[]) {
  const { width, height } = sprites[0];
  const texture = canvas(scene, key, width * sprites.length, height);
  if (!texture) return;
  sprites.forEach((sprite, i) => {
    sprite.draw(texture.getContext(), i * width);
    texture.add(i, 0, i * width, 0, width, height);
  });
  texture.refresh();
}
