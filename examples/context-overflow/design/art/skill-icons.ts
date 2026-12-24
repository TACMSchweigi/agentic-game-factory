import type Phaser from "phaser";
import { COLOR } from "../tokens";
import { frames, Pixels } from "./pixels";

export const ICON = 16;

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

/** Bakes the HUD's skill icons and the subagent "drone". */
export function bakeSkillIcons(scene: Phaser.Scene) {
  frames(scene, "icon-grep", [grep()]);
  frames(scene, "icon-edit", [edit()]);
  frames(scene, "icon-sed", [sed()]);
  frames(scene, "icon-xargs", [xargs()]);
  frames(scene, "icon-bash", [bash()]);
  frames(scene, "icon-subagent", [subagent()]);
  frames(scene, "drone", [drone()]);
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

// XARGS: a shell pipe, "|", with a beam running through it into a blast.
function xargs() {
  const icon = new Pixels(ICON, ICON);
  icon.rect(1, 7, 8, 2, COLOR.spark);
  icon.rect(4, 2, 2, 12, COLOR.text);
  icon.each(11, 8, (dx, dy) => {
    const r = Math.abs(dx) + Math.abs(dy);
    if (r > 5) return undefined;
    return r > 3.5 ? COLOR.hakui : r > 1.5 ? COLOR.spark : COLOR.white;
  });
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
