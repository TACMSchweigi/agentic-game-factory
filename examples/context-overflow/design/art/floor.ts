import type Phaser from "phaser";
import { drawMono } from "../mono";
import { COLOR } from "../tokens";
import { sharpCanvas } from "./pixels";

// The floor: one tile of legacy Java, repeated without end under the camera. Short snippets at uneven spots, with
// empty floor between them, so the repeat (every 720x420 art px, about one view) is hard to spot.
export const TILE = { width: 720, height: 420 };
const LINE = 8;
const CHAR = 4;

const SNIPPETS: readonly { x: number; y: number; lines: readonly string[] }[] = [
  {
    x: 20,
    y: 16,
    lines: [
      "public Order process(Long id) {",
      "  Order order = dao.find(id);",
      "  return order.getItems().get(0);",
      "}",
    ],
  },
  { x: 380, y: 52, lines: ["// TODO: remove before release", "@Deprecated", "void legacyInit() {}"] },
  {
    x: 210,
    y: 150,
    lines: ["try {", "  service.retry(null);", "} catch (Exception e) {", "  // ignore", "}"],
  },
  { x: 560, y: 196, lines: ["if (user != null) {", "  user.getName();", "}"] },
  {
    x: 40,
    y: 268,
    lines: [
      "AbstractFactoryFactory f =",
      "  FactoryProvider.get().create();",
      "f.newFactory().newInstance();",
    ],
  },
  {
    x: 430,
    y: 316,
    lines: ["static final int MAX = 42;", "synchronized void tick() {", "  counter++;", "}"],
  },
  { x: 250, y: 378, lines: ["throw new IllegalStateException();"] },
];

export function bakeFloor(scene: Phaser.Scene) {
  const texture = sharpCanvas(scene, "floor", TILE.width, TILE.height);
  if (!texture) return;
  const ctx = texture.getContext();
  ctx.fillStyle = COLOR.ide;
  ctx.fillRect(0, 0, TILE.width, TILE.height);
  ctx.fillStyle = COLOR.glyph;
  for (const { x, y, lines } of SNIPPETS)
    lines.forEach((line, i) => drawMono(ctx, line, x, y + (i + 0.5) * LINE, CHAR));
  texture.refresh();
}
