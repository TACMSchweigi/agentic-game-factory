// A 3x5 pixel font for the glyphs on enemies, drops and damage numbers (code is drawn by mono.ts): each glyph is five rows of three, "x" lit.
// Lower case draws as upper case; a character without a glyph leaves its cell empty.
const GLYPHS: Record<string, string> = {
  A: ".x.x.xxxxx.xx.x",
  B: "xx.x.xxx.x.xxx.",
  C: ".xxx..x..x...xx",
  D: "xx.x.xx.xx.xxx.",
  E: "xxxx..xx.x..xxx",
  F: "xxxx..xx.x..x..",
  G: ".xxx..x.xx.x.xx",
  H: "x.xx.xxxxx.xx.x",
  I: "xxx.x..x..x.xxx",
  J: "..x..x..xx.x.x.",
  K: "x.xx.xxx.x.xx.x",
  L: "x..x..x..x..xxx",
  M: "x.xxxxxxxx.xx.x",
  N: "xxxx.xx.xx.xx.x",
  O: ".x.x.xx.xx.x.x.",
  P: "xx.x.xxx.x..x..",
  Q: ".x.x.xx.xxx..xx",
  R: "xx.x.xxx.x.xx.x",
  S: ".xxx...x...xxx.",
  T: "xxx.x..x..x..x.",
  U: "x.xx.xx.xx.xxxx",
  V: "x.xx.xx.xx.x.x.",
  W: "x.xx.xxxxxxxx.x",
  X: "x.xx.x.x.x.xx.x",
  Y: "x.xx.x.x..x..x.",
  Z: "xxx..x.x.x..xxx",
  "0": "xxxx.xx.xx.xxxx",
  "1": ".x.xx..x..x.xxx",
  "2": "xx...x.x.x..xxx",
  "3": "xx...x.x...xxx.",
  "4": "x.xx.xxxx..x..x",
  "5": "xxxx..xx...xxx.",
  "6": ".xxx..xxxx.xxxx",
  "7": "xxx..x.x..x..x.",
  "8": "xxxx.xxxxx.xxxx",
  "9": "xxxx.xxxx..xxx.",
  "{": ".xx.x.x...x..xx",
  "}": "xx..x...x.x.xx.",
  "(": ".x.x..x..x...x.",
  ")": ".x...x..x..x.x.",
  ";": "....x.....x.x..",
  ":": "....x.....x....",
  "=": "...xxx...xxx...",
  "!": ".x..x..x.....x.",
  ".": ".............x.",
  ",": "..........x.x..",
  "<": "..x.x.x...x...x",
  ">": "x...x...x.x.x..",
  "+": "....x.xxx.x....",
  "-": "......xxx......",
  _: "............xxx",
  "/": "..x..x.x.x..x..",
  "|": ".x..x..x..x..x.",
  "@": "xxxx.xx.xx...xx",
  '"': "x.xx.x.........",
  "?": "xx...x.x.....x.",
};

export const GLYPH_W = 3;
export const GLYPH_H = 5;
const ADVANCE = GLYPH_W + 1;

/** Draws `text` in the 3x5 font onto a canvas, one cell per art pixel times `scale`, top left at x, y. */
export function drawText(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, scale = 1) {
  Array.from(text.toUpperCase()).forEach((char, i) => {
    const glyph = GLYPHS[char];
    if (!glyph) return;
    for (let cell = 0; cell < glyph.length; cell++)
      if (glyph[cell] === "x")
        ctx.fillRect(
          x + (i * ADVANCE + (cell % GLYPH_W)) * scale,
          y + Math.floor(cell / GLYPH_W) * scale,
          scale,
          scale,
        );
  });
}
