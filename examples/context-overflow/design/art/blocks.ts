import type Phaser from "phaser";
import { CODE, SIZES, SLAB } from "../../domain/blocks";
import { drawMono } from "../mono";
import { COLOR } from "../tokens";
import { sharpCanvas } from "./pixels";

// The person's IntelliJ scheme: Darcula with red comments and blue method calls.
export const IDE = {
  background: "#2b2b2b",
  gutter: "#313335",
  lineNumber: "#606366",
  text: "#a9b7c6",
  comment: "#ff0000",
  string: "#6a8759",
  annotation: "#bbb529",
  keyword: "#cc7832",
  number: "#6897bb",
  declaration: "#ffc66d",
  call: "#84a4df",
};
export const EDGE = "#55585a";
export const SIDE = "#3c3f41";
/** The shadow falls this far right and down, art px. */
const SHADOW = 7;

// Tried in this order at each spot of a line; what none takes stays in the text colour.
const SYNTAX: readonly (readonly [keyof typeof IDE, RegExp])[] = [
  ["comment", /\/\/.*/y],
  ["string", /"[^"]*"/y],
  ["annotation", /@\w+/y],
  [
    "keyword",
    /\b(?:public|private|static|volatile|synchronized|class|enum|int|double|void|return|throw|for|while|if|else|switch|case|default|try|catch|new|this|null|true|false)\b|[;,]/y,
  ],
  ["number", /\b\d+\b/y],
  ["text", /(?<=new )\w+/y],
  // A name after its type, as in `int hashCode(`; after `return` it is a call.
  ["declaration", /(?<=[\w>] )(?<!\breturn )\w+(?=\()/y],
  ["call", /\b\w+(?=\()/y],
  ["text", /\w+|./y],
];

/** Bakes "block-0", "block-1", ...: each piece of CODE as a raised slab with line numbers, a front side and a shadow. */
export function bakeBlocks(scene: Phaser.Scene) {
  CODE.forEach((lines, i) => {
    const { w: width, h: height } = SIZES[i];
    const top = height - SLAB.side;
    const texture = sharpCanvas(scene, `block-${i}`, width + SHADOW, height + SHADOW);
    if (!texture) return;
    const ctx = texture.getContext();
    const fill = (color: string, x: number, y: number, w: number, h: number) => {
      ctx.fillStyle = color;
      ctx.fillRect(x, y, w, h);
    };
    fill("rgba(0, 0, 0, 0.5)", SHADOW, SHADOW, width, height);
    fill(SIDE, 0, 0, width, height);
    fill(IDE.background, 0, 0, width, top);
    fill(IDE.gutter, 0, 0, SLAB.gutter, top);
    fill(EDGE, 0, 0, width, 1);
    fill(EDGE, 0, 0, 1, top);
    fill(COLOR.outline, 0, top, width, 1);
    lines.forEach((line, row) => {
      const y = SLAB.pad + (row + 0.5) * SLAB.line;
      ctx.fillStyle = IDE.lineNumber;
      const number = String(row + 1);
      drawMono(ctx, number, SLAB.gutter - 2 - number.length * SLAB.char, y, SLAB.char);
      drawCode(ctx, line, SLAB.gutter + SLAB.pad, y, SLAB.char);
    });
    texture.refresh();
  });
}

/** Draws a line of Java in the IDE's colours: its left edge at x, its middle at y, `advance` art px a character. */
export function drawCode(ctx: CanvasRenderingContext2D, line: string, x: number, y: number, advance: number) {
  for (let at = 0; at < line.length;) {
    for (const [color, pattern] of SYNTAX) {
      pattern.lastIndex = at;
      const word = pattern.exec(line)?.[0];
      if (!word) continue;
      ctx.fillStyle = IDE[color];
      drawMono(ctx, word, x + at * advance, y, advance);
      at += word.length;
      break;
    }
  }
}
