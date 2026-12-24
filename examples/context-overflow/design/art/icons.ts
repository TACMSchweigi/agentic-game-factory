import type Phaser from "phaser";
import { drawText, GLYPH_H, GLYPH_W } from "../font";
import { COLOR } from "../tokens";
import { canvas, frames, Pixels } from "./pixels";
import { bakeSkillIcons, ICON } from "./skill-icons";

export const SWEEP_FRAMES = 16;
// The sweep darkens what it covers rather than hiding it, so the icon still reads while it cools down.
const SWEEP_ALPHA = 0.7;

// The upgrade icons: "#" is the icon's colour, "w" a highlight.
const BOLT = [
  "................",
  ".........####...",
  "........####....",
  ".......####.....",
  "......####......",
  ".....####.......",
  "....#########...",
  "...#########....",
  ".......####.....",
  "......####......",
  ".....####.......",
  "....###.........",
  "...##...........",
  "..#.............",
];
const MAGNET = [
  "................",
  "..wwww....wwww..",
  "..wwww....wwww..",
  "..####....####..",
  "..####....####..",
  "..####....####..",
  "..####....####..",
  "..####....####..",
  "..#####..#####..",
  "...##########...",
  "....########....",
  ".....######.....",
];
const CHEVRONS = [
  "................",
  ".......##.......",
  "......####......",
  ".....######.....",
  "....###..###....",
  "...###....###...",
  "..###..##..###..",
  "......####......",
  ".....######.....",
  "....###..###....",
  "...###....###...",
  "..###......###..",
];
const HEART = [
  "................",
  "................",
  "..####....####..",
  ".##ww##..######.",
  ".#ww###########.",
  ".##############.",
  ".##############.",
  "..############..",
  "...##########...",
  "....########....",
  ".....######.....",
  "......####......",
  ".......##.......",
];
// LONG THINK's hourglass, HOT PATH's flame and TRY/CATCH's shield.
const HOURGLASS = [
  "................",
  "..############..",
  "..############..",
  "...#wwwwwwww#...",
  "...##wwwwww##...",
  "....##wwww##....",
  ".....##ww##.....",
  "......####......",
  ".....##..##.....",
  "....##.ww.##....",
  "...##.wwww.##...",
  "...#wwwwwwww#...",
  "..############..",
  "..############..",
];
const FLAME = [
  "................",
  ".......##.......",
  ".......###......",
  "......####......",
  ".....#####.#....",
  "....######.##...",
  "...##########...",
  "...###ww######..",
  "..###wwww#####..",
  "..###wwwww####..",
  "..###wwwww####..",
  "...###www####...",
  "....########....",
];
const SHIELD = [
  "................",
  "..#####..#####..",
  "..############..",
  "..##ww########..",
  "..##ww########..",
  "..##ww########..",
  "..##ww########..",
  "..############..",
  "...##########...",
  "...##########...",
  "....########....",
  ".....######.....",
  "......####......",
  ".......##.......",
];
// The artifact icons: an atom, a page of tags, and boxes joined by lines.
const ATOM = [
  "................",
  "......####......",
  ".....#....#.....",
  "..####....####..",
  ".#...##..##...#.",
  ".#....#..#....#.",
  "..#...####...#..",
  "...#.##ww##.#...",
  "...#.##ww##.#...",
  "..#...####...#..",
  ".#....#..#....#.",
  ".#...##..##...#.",
  "..####....####..",
  ".....#....#.....",
  "......####......",
];
const PAGE = [
  "................",
  "..#########.....",
  "..#########w....",
  "..#########ww...",
  "..############..",
  "..############..",
  "..###.####.###..",
  "..##.######.##..",
  "..#.########.#..",
  "..##.######.##..",
  "..###.####.###..",
  "..############..",
  "..############..",
  "..############..",
];
const CHART = [
  "................",
  ".....######.....",
  ".....#wwww#.....",
  ".....######.....",
  ".......##.......",
  ".......##.......",
  "...##########...",
  "...##......##...",
  "...##......##...",
  ".######..######.",
  ".#wwww#..#wwww#.",
  ".######..######.",
];

function shape(rows: readonly string[], color: string) {
  const icon = new Pixels(ICON, ICON);
  rows.forEach((row, y) =>
    Array.from(row).forEach((char, x) => {
      if (char === "#") icon.set(x, y, color);
      else if (char === "w") icon.set(x, y, COLOR.white);
    }),
  );
  return icon.outline(COLOR.outline);
}

/** Bakes the HUD's skill, upgrade and artifact icons, the cooldown "sweep" and the damage "digits". */
export function bakeIcons(scene: Phaser.Scene) {
  bakeSkillIcons(scene);
  frames(scene, "icon-inference", [shape(BOLT, COLOR.spark)]);
  frames(scene, "icon-retrieval", [shape(MAGNET, COLOR.error)]);
  frames(scene, "icon-tier", [shape(CHEVRONS, COLOR.up)]);
  frames(scene, "icon-uptime", [shape(HEART, COLOR.hakui)]);
  frames(scene, "icon-think", [shape(HOURGLASS, COLOR.violetLight)]);
  frames(scene, "icon-hotpath", [shape(FLAME, COLOR.hakui)]);
  frames(scene, "icon-trycatch", [shape(SHIELD, COLOR.token)]);
  frames(scene, "icon-react", [shape(ATOM, COLOR.token)]);
  frames(scene, "icon-html", [shape(PAGE, COLOR.hakui)]);
  frames(scene, "icon-diagram", [shape(CHART, COLOR.up)]);
  bakeSweep(scene);
  bakeDigits(scene);
}

// Frame k covers k/15 of the icon with a clockwise pie from 12 o'clock: frame 15 all of it, frame 0 nothing.
function bakeSweep(scene: Phaser.Scene) {
  const texture = canvas(scene, "sweep", ICON * SWEEP_FRAMES, ICON);
  if (!texture) return;
  const ctx = texture.getContext();
  ctx.globalAlpha = SWEEP_ALPHA;
  for (let frame = 0; frame < SWEEP_FRAMES; frame++) {
    const limit = (frame / (SWEEP_FRAMES - 1)) * 2 * Math.PI;
    const pie = new Pixels(ICON, ICON).each(ICON / 2, ICON / 2, (dx, dy) => {
      const angle = Math.atan2(dx, -dy);
      return (angle < 0 ? angle + 2 * Math.PI : angle) < limit ? COLOR.outline : undefined;
    });
    pie.draw(ctx, frame * ICON);
    texture.add(frame, 0, frame * ICON, 0, ICON, ICON);
  }
  texture.refresh();
}

export const DIGIT_W = GLYPH_W + 2;
const DIGIT_H = GLYPH_H + 2;

// "digits": 0 to 9 for the damage numbers, white so they tint, in a 1 px dark outline so they read over a swarm.
function bakeDigits(scene: Phaser.Scene) {
  const texture = canvas(scene, "digits", DIGIT_W * 10, DIGIT_H);
  if (!texture) return;
  const ctx = texture.getContext();
  for (let digit = 0; digit < 10; digit++) {
    const x = digit * DIGIT_W;
    ctx.fillStyle = COLOR.outline;
    for (let dy = 0; dy <= 2; dy++) for (let dx = 0; dx <= 2; dx++) drawText(ctx, String(digit), x + dx, dy);
    ctx.fillStyle = COLOR.white;
    drawText(ctx, String(digit), x + 1, 1);
    texture.add(digit, 0, x, 0, DIGIT_W, DIGIT_H);
  }
  texture.refresh();
}
