// Code to read: the player's own monospace font, drawn at the canvas's full resolution. The 3x5 font (font.ts) has
// capitals only and is two screen pixels coarse, too rough for code a puzzle asks the player to understand.
const FAMILY = 'Consolas, Menlo, "DejaVu Sans Mono", monospace';
const PROBE = 100;

/** Draws `text` with its left edge at x and its line's middle at y, each character `advance` art px wide. */
export function drawMono(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, advance: number) {
  ctx.font = `${PROBE}px ${FAMILY}`;
  // Sized by the font's own width, so the code fits its slab whichever of the fonts the player has.
  const size = (advance * PROBE) / ctx.measureText("0").width;
  ctx.font = `${size}px ${FAMILY}`;
  ctx.textBaseline = "middle";
  ctx.fillText(text, x, y);
}
