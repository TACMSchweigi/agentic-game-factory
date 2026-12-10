import type { Point } from "./cluster";

/**
 * How far along a beam from `from` in the unit direction `dir`, `length` long, the point `p` lies, when it lies within
 * `reach` of the beam; -1 when it lies farther. Grep orders its hits by this distance.
 */
export function alongBeam(p: Point, from: Point, dir: Point, length: number, reach: number) {
  const dx = p.x - from.x;
  const dy = p.y - from.y;
  const t = Math.min(length, Math.max(0, dx * dir.x + dy * dir.y));
  const ox = dx - dir.x * t;
  const oy = dy - dir.y * t;
  return ox * ox + oy * oy <= reach * reach ? t : -1;
}

/** Whether `p` lies within `radius` of `centre` and within `arc` / 2 degrees of the unit direction `facing`. */
export function inSector(p: Point, centre: Point, facing: Point, radius: number, arc: number) {
  const dx = p.x - centre.x;
  const dy = p.y - centre.y;
  const d2 = dx * dx + dy * dy;
  if (d2 > radius * radius) return false;
  if (d2 === 0) return true;
  return dx * facing.x + dy * facing.y >= Math.cos((arc / 2) * (Math.PI / 180)) * Math.sqrt(d2);
}
