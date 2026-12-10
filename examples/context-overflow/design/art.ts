import type Phaser from "phaser";
import { bakeEffects } from "./art/effects";
import { bakeIcons } from "./art/icons";
import { canvas, frames, Pixels } from "./art/pixels";
import { drawText } from "./font";
import { COLOR } from "./tokens";

// The skills size their hit areas and scale their sprites by the textures' own measures.
export { ARC_RADIUS, BLAST_FRAMES, BLAST_RADIUS } from "./art/effects";
export { SWEEP_FRAMES } from "./art/icons";

const HAKUI = [
  "................",
  "................",
  "......cccc......",
  "................",
  "................",
  "....oooooooo....",
  "...oTTTTTTTTo...",
  "..otTTttttttdo..",
  "..ottettttetdo..",
  "..ottettttetdo..",
  "..otttttttttdo..",
  "..otttttttttdo..",
  "..oddddddddddo..",
  "...oddddddddo...",
  "....oooooooo....",
  "....oo....oo....",
];

const TOKEN = ["..b..", ".bcb.", "bcbbb", ".bbb.", "..b.."];

export const TILE = { width: 256, height: 168 };
const CODE = [
  "public class OrderServiceImpl implements OrderService {",
  "  private static final Logger LOG = Logger.get();",
  "  private OrderDao dao;",
  "",
  "  public Order process(Long id) throws Exception {",
  "    Order order = dao.find(id);",
  "    if (order != null) {",
  "      order.validate();",
  "    }",
  "    return order.getItems().get(0).getOrder();",
  "  }",
  "",
  "  public void retry() {",
  "    try {",
  "      process(null);",
  "    } catch (Exception e) {",
  "      // TODO: handle",
  "    }",
  "  }",
  "}",
];

/**
 * Bakes every texture the game shows, sprites as grids of characters, one art pixel each (PALETTE in art/pixels.ts).
 * A texture that exists already is kept, so a restart bakes nothing.
 */
export function bake(scene: Phaser.Scene) {
  frames(scene, "hakui", [
    grid(HAKUI),
    grid(HAKUI.map((row, y) => (y === 2 ? row.replaceAll("c", ".") : row))),
  ]);
  frames(scene, "token", [grid(TOKEN)]);
  bakeFloor(scene);
  bakeNpe(scene);
  bakeEffects(scene);
  bakeIcons(scene);
}

function grid(rows: readonly string[]) {
  const sprite = new Pixels(rows[0].length, rows.length);
  sprite.rows(rows);
  return sprite;
}

// A NullPointerException: an error-red block with its glyph in the background colour, legs swapping each frame.
function bakeNpe(scene: Phaser.Scene) {
  const texture = canvas(scene, "npe", 32, 16);
  if (!texture) return;
  const ctx = texture.getContext();
  for (let frame = 0; frame < 2; frame++) {
    const x = frame * 16;
    ctx.fillStyle = COLOR.outline;
    ctx.fillRect(x + 1, 3, 14, 11);
    ctx.fillRect(x, 4, 16, 9);
    ctx.fillStyle = COLOR.error;
    ctx.fillRect(x + 2, 4, 12, 9);
    ctx.fillRect(x + 1, 5, 14, 7);
    ctx.fillStyle = COLOR.ide;
    drawText(ctx, "NPE", x + 3, 6);
    ctx.fillStyle = COLOR.outline;
    const legs = frame ? [3, 10] : [5, 8];
    for (const leg of legs) ctx.fillRect(x + leg, 14, 2, 2);
    texture.add(frame, 0, x, 0, 16, 16);
  }
  texture.refresh();
}

function bakeFloor(scene: Phaser.Scene) {
  const texture = canvas(scene, "floor", TILE.width, TILE.height);
  if (!texture) return;
  const ctx = texture.getContext();
  ctx.fillStyle = COLOR.ide;
  ctx.fillRect(0, 0, TILE.width, TILE.height);
  ctx.fillStyle = COLOR.glyph;
  CODE.forEach((line, i) => drawText(ctx, line, 4, 4 + i * 8));
  texture.refresh();
}
