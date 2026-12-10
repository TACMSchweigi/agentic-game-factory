export type Point = { x: number; y: number };

/**
 * The point with the most other points within `radius`, among the first `count` points that lie within `range` of
 * `from`; -1 when none does. Bash aims here. Quadratic in the points in range, run once per cooldown.
 */
export function densest(points: readonly Point[], count: number, from: Point, range: number, radius: number) {
  let best = -1;
  let bestCount = -1;
  const r2 = radius * radius;
  const range2 = range * range;
  for (let i = 0; i < count; i++) {
    const p = points[i];
    if (distance2(p, from) > range2) continue;
    let neighbours = 0;
    for (let j = 0; j < count; j++) if (j !== i && distance2(p, points[j]) <= r2) neighbours++;
    if (neighbours <= bestCount) continue;
    best = i;
    bestCount = neighbours;
  }
  return best;
}

export const distance2 = (a: Point, b: Point) => (a.x - b.x) ** 2 + (a.y - b.y) ** 2;
