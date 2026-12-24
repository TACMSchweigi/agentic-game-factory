// What the exceptions look like when they act, from the person's sketches in design/sketches/acts.png: whole grids, or
// changes to the movement frames in exceptions.ts. Each kind's pictures come in pairs, one pair per POSE.
import { Pixels } from "./pixels";

type Grid = readonly string[];

const NPE_OPEN = [
  "...oo..........oo...",
  "..oRRo.oooooo.oRRo..",
  "..oRrroRRRRrrorrRo..",
  "..oRwwwwrrrrwwwwro..",
  "..oRwwowrrrrwowwro..",
  "..oRrrrrrrrrrrrrro..",
  ".oRrwwoowwoowwoorro.",
  ".oRowwoowwoowwooRro.",
  ".oroooooooooooRRoxo.",
  ".oroooooooooRRRooxo.",
  ".oroooooooRRRooooxo.",
  ".oroooooRRRooooooxo.",
  ".orooooRRRoooooooxo.",
  ".oroooRRoooooooooxo.",
  ".orroowwoowwoowwxxo.",
  "..orrowwoowwoowxxo..",
];

/** A NullPointerException's walk with its mouth wide open: only its feet stay. */
export const bite = (walk: Grid) => [...NPE_OPEN, ...walk.slice(NPE_OPEN.length)];

/** A RuntimeException hovering behind its folded wings. */
export const BAT_FOLD = [
  ".......o....o.......",
  "......oRooooRo......",
  "......oRoRRoRo......",
  "......oRRRrrro......",
  ".....oRRrrrrrro.....",
  ".....oRyyrryyro.....",
  "....oxxyorroyxxo....",
  "....oxxxorroxxxo....",
  "....oxxxxooxxxxo....",
  "....oxxxxooxxxxo....",
  ".....oxxxooxxxo.....",
  "......oxxooxxo......",
  ".......oo..oo.......",
  "....................",
];

/** A RuntimeException diving to the right, its tail a long flame, then a short one. */
export const BAT_DIVE = [
  ["..oo...", ".oyyooo", "oyffyyy", "oyffyyy", ".oyyooo", "..oo..."],
  [".......", "...oooo", "..oyfyy", "..oyfyy", "...oooo", "......."],
].map((flame) => [
  "....................",
  "......oooo..........",
  ".....oxxxxooo.......",
  "......oxxxxxxoooo...",
  `${flame[0]}oxxxRRRRRoo..`,
  `${flame[1]}orrRRRRfoRRo.`,
  `${flame[2]}orrrRRRffRRRo`,
  `${flame[3]}orrrrrrffrrro`,
  `${flame[4]}orrrrrrforro.`,
  `${flame[5]}oxxxrrrrroo..`,
  "......oxxxxxxoooo...",
  ".....oxxxxooo.......",
  "......oooo..........",
  "....................",
]);

const BRUTE_HOLD = [
  "...o..................o...",
  "..opo.....oooooo.....opo..",
  "..oppo..ookkkkkkoo..oppo..",
  "..oppoookkkkkkkkkkoooppo..",
  "...oppoooookkkkoooooppo...",
  "....oppffffkkkkffffppo....",
  "..oooooooooooooooooooooo..",
  ".oppppppppppppppppppppppo.",
  ".oppxxxxxxxxxxxxxxxxxxmmo.",
  ".oppxxxxxxxwwwwxxxxxxxmmo.",
  ".oppxxxxxxxwwwwxxxxxxxmmo.",
  ".oppxxxxxxxwwwwxxxxxxxmmo.",
  ".oppxxxxxxxwwwwxxxxxxxmmo.",
  ".oppxxxxxxxwwwwxxxxxxxmmo.",
  ".oppxxxxxxxwwwwxxxxxxxmmo.",
  ".oppxxxxxxxxxxxxxxxxxxmmo.",
  "..oppxxxxxxwwwwxxxxxxmmo..",
  "...oppxxxxxwwwwxxxxxmmo...",
  "....ooppxxxxxxxxxxmmoo....",
  "......ooppxxxxxxmmoo......",
  "....oossoppxxxxmmossoo....",
  "....osssssoppmmosssso.....",
  ".....ooooo.oooo.oooo......",
  "..........................",
];

/** A CheckedException's shield thrust forward: bright on the impact, then held. */
export const BRUTE_RAM = [
  BRUTE_HOLD.map((row, y) => (y < 6 || y > 19 ? row : row.replaceAll("x", "r").replaceAll(/[pm]/g, "f"))),
  BRUTE_HOLD,
];

const HULK_PUFF = ["....mmmm....................mmmm....", "...ommmmo..................ommmmo..."];
const HULK_THROAT = [
  "xxxrrrowwwowwwowwwowwwowwwowworrrxxx",
  "xxxrrroowooowooowooowooowoooworrrxxx",
  "xxxrrroookkkkkkkkkkkkkkkkkkooorrrxxx",
  "ooorrrookkrryyyyffffyyyyrrkkoorrrooo",
  "..orrrookkrryyyyffffyyyyrrkkoorrro..",
  "..orrroookkkkkkkkkkkkkkkkkkooorrro..",
  "..orrroowooowooowooowooowoooworrro..",
  "..orrrowwwowwwowwwowwwowwwowworrro..",
];

/** An AbstractFactoryFactory's walk with its jaws apart and smoke from its chimneys. */
export const spit = (walk: Grid) => [...HULK_PUFF, ...walk.slice(2, 19), ...HULK_THROAT, ...walk.slice(27)];

/** An IndexOutOfBoundsException's movement frame with a red eye. */
export const redEye = (fly: Grid) =>
  fly.map((row) => row.replace("uuoouu", "rrffrr").replace("wuuuuw", "wrrrrw"));

// The eye's part of each row with its lid shut, from the row the eye starts in, at the column in front.
const LID: readonly (readonly [number, string])[] = [
  [15, "Vv"],
  [13, "VVVvvv"],
  [12, "VVVVvvvv"],
  [11, "uuuuuuuuuu"],
  [11, "owwuoouwwo"],
  [11, "oooooooooo"],
  [11, "vvvvuuuuuu"],
  [12, "vvvvuuuu"],
  [13, "vvuuuu"],
  [15, "vu"],
];
const LID_TOP = 6;

/** An IndexOutOfBoundsException's wings-up frame, squinting from its own shot. */
export const squint = (up: Grid) =>
  up.map((row, y) => {
    const lid = LID[y - LID_TOP];
    return lid ? row.slice(0, lid[0]) + lid[1] + row.slice(lid[0] + lid[1].length) : row;
  });

// The ClassCastException's slime ends and its robot begins at this column, the middle.
const SEAM = 13;
const mirror = (half: string) => Array.from(half).reverse().join("");
const slime = (row: string) => row.slice(0, SEAM) + mirror(row.slice(0, SEAM));
const robot = (row: string) => mirror(row.slice(SEAM)) + row.slice(SEAM);

/** A ClassCastException as all slime, then as all robot. */
export const casts = (walk: Grid) => [walk.map(slime), walk.map(robot)];

// Each band of 3 rows slides this many px to the right.
const TEARS = [
  [0, 4, -3, 2, -4],
  [-3, 1, 4, -4, 0],
];

/** A ClassCastException torn into bands of slime and robot as it teleports. */
export const glitches = (walk: Grid) =>
  TEARS.map((tear) =>
    walk.map((row, y) => {
      const band = Math.floor(y / 3);
      const shift = tear[band % tear.length];
      const torn = band % 2 ? slime(row) : robot(row);
      return shift < 0
        ? torn.slice(-shift) + ".".repeat(-shift)
        : (".".repeat(shift) + torn).slice(0, row.length);
    }),
  );

// Room around a sprite for its flying pixels, art px.
const PAD = 8;
// Each frame of a death: how far from the centre the pixels are, as a factor, and how many of 100 are left.
const DEATHS = [
  { spread: 1.1, left: 85 },
  { spread: 1.45, left: 50 },
];

/** A sprite breaking into its pixels, 2x2 at a time, without its outline: two frames. */
export const shatter = (rows: Grid) =>
  DEATHS.map(({ spread, left }) => {
    const width = rows[0].length;
    const sprite = new Pixels(width + 2 * PAD, rows.length + 2 * PAD);
    for (let y = 0; y < rows.length; y += 2)
      for (let x = 0; x < width; x += 2) {
        // A fixed scatter that looks random: the same pixels fly the same way in both frames.
        const roll = (((x * 73856093) ^ (y * 19349663)) >>> 3) % 100;
        if (roll >= left) continue;
        const by = spread + (roll % 10) / 25;
        const block = [0, 1].map((dy) => (rows[y + dy] ?? "").slice(x, x + 2).replaceAll("o", "."));
        sprite.rows(
          block,
          Math.round(width / 2 + (x - width / 2) * by) + PAD,
          Math.round(rows.length / 2 + (y - rows.length / 2) * by) + PAD,
        );
      }
    return sprite;
  });
