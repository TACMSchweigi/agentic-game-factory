import type Phaser from "phaser";
import { drawText, GLYPH_H, GLYPH_W } from "../font";
import { COLOR } from "../tokens";
import { canvas, frames, Pixels } from "./pixels";

const ICON = 16;
export const SWEEP_FRAMES = 16;
// The sweep darkens what it covers rather than hiding it, so the icon still reads while it cools down.
const SWEEP_ALPHA = 0.7;

const DRONE = [
  "...cc...",
  ".oooooo.",
  "oTTTTTTo",
  "otettedo",
  "otttttdo",
  "oddddddo",
  ".oooooo.",
  "........",
];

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

/** Bakes the HUD's skill, upgrade and artifact icons, the cooldown "sweep", the damage "digits" and the subagent "drone". */
export function bakeIcons(scene: Phaser.Scene) {
  frames(scene, "icon-grep", [grep()]);
  frames(scene, "icon-edit", [edit()]);
  frames(scene, "icon-sed", [sed()]);
  frames(scene, "icon-bash", [bash()]);
  frames(scene, "icon-subagent", [subagent()]);
  frames(scene, "icon-inference", [shape(BOLT, COLOR.spark)]);
  frames(scene, "icon-retrieval", [shape(MAGNET, COLOR.error)]);
  frames(scene, "icon-tier", [shape(CHEVRONS, COLOR.up)]);
  frames(scene, "icon-uptime", [shape(HEART, COLOR.hakui)]);
  frames(scene, "icon-react", [shape(ATOM, COLOR.token)]);
  frames(scene, "icon-html", [shape(PAGE, COLOR.hakui)]);
  frames(scene, "icon-diagram", [shape(CHART, COLOR.up)]);
  frames(scene, "drone", [drone()]);
  bakeSweep(scene);
  bakeDigits(scene);
}

function drone() {
  const sprite = new Pixels(8, 8);
  sprite.rows(DRONE);
  return sprite;
}

// Grep: a magnifier, a blue lens in a light rim with a glint, its terracotta handle to the bottom right.
function grep() {
  const icon = new Pixels(ICON, ICON);
  for (let i = 0; i < 4; i++) icon.rect(9 + i, 9 + i, 3, 2, i % 2 ? COLOR.hakuiDark : COLOR.hakui);
  icon.each(6, 6, (dx, dy) => {
    const r = Math.hypot(dx, dy);
    if (r > 5.5) return undefined;
    return r > 3.6 ? COLOR.text : COLOR.token;
  });
  icon.rect(4, 3, 2, 1, COLOR.white);
  icon.set(3, 4, COLOR.white);
  return icon.outline(COLOR.outline);
}

// Edit: a pencil on the diagonal, graphite tip at the bottom left, wood, terracotta body, metal band, red eraser.
function edit() {
  const icon = new Pixels(ICON, ICON);
  icon.each(1.5, 14.5, (dx, dy) => {
    const along = (dx - dy) / Math.SQRT2;
    const across = (dx + dy) / Math.SQRT2;
    const half = along < 4 ? (2.2 * along) / 4 : 2.2;
    if (along < 0 || along > 16.5 || Math.abs(across) > half) return undefined;
    if (along < 1.6) return COLOR.outline;
    if (along < 4) return COLOR.flash;
    if (along > 14) return COLOR.error;
    if (along > 12.5) return COLOR.text;
    if (across < -0.7) return COLOR.hakuiLight;
    return across > 0.7 ? COLOR.hakuiDark : COLOR.hakui;
  });
  return icon.outline(COLOR.outline);
}

// SED: Edit's crescent in terracotta, flying to the right with three speed lines behind it.
function sed() {
  const icon = new Pixels(ICON, ICON);
  icon.each(6, 8, (dx, dy) => {
    const inner = Math.hypot(dx + 4, dy);
    if (Math.hypot(dx, dy) > 7.5 || inner < 7.5) return undefined;
    return inner > 10 ? COLOR.white : inner > 8.8 ? COLOR.hakuiLight : COLOR.hakui;
  });
  icon.rect(2, 4, 4, 1, COLOR.text);
  icon.rect(1, 8, 6, 1, COLOR.token);
  icon.rect(2, 11, 4, 1, COLOR.text);
  return icon.outline(COLOR.outline);
}

// Bash: a terminal window with a light title bar and a ">_" prompt.
function bash() {
  const icon = new Pixels(ICON, ICON);
  icon.rect(1, 2, 14, 12, COLOR.text);
  icon.rect(2, 4, 12, 9, COLOR.ide);
  icon.set(12, 2, COLOR.error);
  for (let row = 0; row < 5; row++) icon.rect(3 + (row < 3 ? row : 4 - row), 6 + row, 2, 1, COLOR.hakuiLight);
  icon.rect(8, 10, 4, 1, COLOR.white);
  return icon.outline(COLOR.outline);
}

// Subagent: a mini-Hakui with two blue drones on a dotted orbit around it.
function subagent() {
  const icon = new Pixels(ICON, ICON);
  icon.each(8, 8, (dx, dy) => {
    const r = Math.hypot(dx, dy);
    return r > 6 && r < 7.2 && Math.round(Math.atan2(dy, dx) * 4) % 2 === 0 ? COLOR.dim : undefined;
  });
  icon.rect(11, 1, 4, 4, COLOR.outline);
  icon.rect(1, 11, 4, 4, COLOR.outline);
  icon.rect(12, 2, 2, 2, COLOR.token);
  icon.rect(2, 12, 2, 2, COLOR.token);
  icon.rows(DRONE, 4, 4);
  return icon;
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
