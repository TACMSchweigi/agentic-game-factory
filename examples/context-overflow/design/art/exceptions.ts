import type Phaser from "phaser";
import type { EliteKind } from "../../domain/elites";
import type { EnemyKind } from "../../domain/enemies";
import { BAT_DIVE, BAT_FOLD, bite, BRUTE_RAM, casts, glitches, redEye, shatter, spit, squint } from "./acts";
import { FACTORY } from "./factory";
import { frames, grid } from "./pixels";

// A horned blob whose mouth is an empty, slashed hole.
const NPE_BODY = [
  "...oo..........oo...",
  "..oRRo........oRRo..",
  "..oRRo.oooooo.oRRo..",
  "..oRrroRRRRrrorrRo..",
  "...orrRRRRrrrrrro...",
  "...oRwwwwrrwwwwro...",
  "...oRwwowrrwowwro...",
  "..oRRwwwwrrwwwwrro..",
  "..oRRRrrroorrrrrro..",
  "..oRRrroooooRRrrro..",
  "..oRrroooooRRorrxo..",
  "..orrrooooRRoorxxo..",
  "..orrroooRRoooxxxo..",
  "...orrooRRooooxxo...",
  "...orrrRRooooxxxo...",
  "....orRRrooxxxxo....",
];

const NPE_FEET = [
  ["....oxxrrrxxxoo.....", "....oxxxooooxxxo....", ".....ooo...oxxxo....", "............ooo....."],
  [".....oorrrxxxxxo....", "....oxxxooooxxxo....", "....oxxxo...ooo.....", ".....ooo............"],
];

// A small bat with a spark for a tail.
const BAT_DOWN = [
  ".......o....o.......",
  "......oRooooRo......",
  "......oRoRRoRo......",
  "......oRRRrrro......",
  ".....ooRRrrrroo.....",
  "....oxRRffrffrxo....",
  "...oxxRrforofrxxo...",
  "..oxxxorrrrrroxxxo..",
  ".oxxxoorrrrrrooxxxo.",
  "oxxxo..oorroo..oxxxo",
  "oxoo....oyyo....ooxo",
  ".o......oyyyo.....o.",
  ".........oyo........",
  "..........o.........",
];

const BAT_UP = [
  ".oo....o....o....oo.",
  "oxxo..oRooooRo..oxxo",
  "oxxxo.oRoRRoRo.oxxxo",
  "oxxxxooRRRrrrooxxxxo",
  ".ooxxxoRRrrrroxxxoo.",
  "...oxxRRffrffrxxo...",
  "...oxxRrforofrxxo...",
  "....ooorrrrrrooo....",
  "......orrrrrro......",
  ".......oorroo.......",
  "........oyyo........",
  "........oyyyo.......",
  ".........oyo........",
  "..........o.........",
];

// A horned brute behind a `!` shield.
const BRUTE_BODY = [
  "...o..................o...",
  "..opo.....oooooo.....opo..",
  "..oppo..ookkkkkkoo..oppo..",
  "..oppoookkkkkkkkkkoooppo..",
  "...oppoooookkkkoooooppo...",
  "....oppffffkkkkffffppo....",
  "....okkffofkkkkfoffkko....",
  "....okkffffkkkkffffkko....",
  "....okkkkkkkkkkkkkkkko....",
  "...oppppppppppppppppppo...",
  ".oooppxxxxxxxxxxxxxxmmooo.",
  "okkkppxxxxxxwwxxxxxxmmkkko",
  "okkkppxxxxxxwwxxxxxxmmkkko",
  "okkkppxxxxxxwwxxxxxxmmkkko",
  "okkkppxxxxxxwwxxxxxxmmkkko",
  ".ooooppxxxxxwwxxxxxmmoooo.",
  ".....oppxxxxxxxxxxmmo.....",
  "......oppxxxwwxxxmmo......",
  ".......ooppxwwxmmoo.......",
];

const BRUTE_FEET = [
  [
    "......ooooppxxmmo.........",
    ".....osssssppmmooooo......",
    ".....osssssopmossssso.....",
    "......ooooo.ooossssso.....",
    "...............ooooo......",
  ],
  [
    ".........oppxxmmoooo......",
    "......oooooppmmssssso.....",
    ".....osssssopmossssso.....",
    ".....osssssooo.ooooo......",
    "......ooooo...............",
  ],
];

// A one-eyed flyer with [ ] wings.
const EYE_DOWN = [
  "................................",
  "...........oo......oo...........",
  "..........oVVo....oVVo..........",
  "..........oVVooooooVVo..........",
  ".ooooooo..oVVVVVVvvVVo..ooooooo.",
  "oVVVVVVVo..oVVVVvvvvo..oVVVVVVVo",
  "oVVVVVVVo.oVVVVwwvvvvo.oVVVVVVVo",
  "oVVVVVVVooVVVwwwwwwvvvooVVVVVVVo",
  "ovvvoooooVVVwwwwwwwwvvvooooovvvo",
  "ovvvoooooVVwwwuuuuwwwvvooooovvvo",
  "ovvvuuuuuVVwwuuoouuwwvuuuuuuvvvo",
  "ovvvuuuuuVvwwuuoouuwwuuuuuuuvvvo",
  "ovvvooooovvwwuuoouuwwuuooooovvvo",
  "ovvvo...ovvvwwuuuuwwuuuo...ovvvo",
  "ovvvoooo.ovvvwwwwwwuuuo.oooovvvo",
  "ouuuuuuuo.ovvvvwwuuuuo.ouuuuuuuo",
  "ouuuuuuuo..ovvvvuuuuo..ouuuuuuuo",
  ".ooooooo....ovvuuuuo....ooooooo.",
  "...........ouuouuouuo...........",
  "...........ouuouuouuo...........",
  "............ooouuooo............",
  "...............oo...............",
];

const EYE_UP = [
  "................................",
  ".ooooooo...oo......oo...ooooooo.",
  "oVVVVVVVo.oVVo....oVVo.oVVVVVVVo",
  "oVVVVVVVo.oVVooooooVVo.oVVVVVVVo",
  "oVVVVVVVo.oVVVVVVvvVVo.oVVVVVVVo",
  "ovvvoooo...oVVVVvvvvo...oooovvvo",
  "ovvvoooooooVVVVwwvvvvooooooovvvo",
  "ovvvuuuuuuVVVwwwwwwvvvuuuuuuvvvo",
  "ovvvuuuuuVVVwwwwwwwwvvvuuuuuvvvo",
  "ovvvoooooVVwwwuuuuwwwvvooooovvvo",
  "ovvvo...oVVwwuuoouuwwvuo...ovvvo",
  "ovvvoooooVvwwuuoouuwwuuooooovvvo",
  "ouuuuuuuovvwwuuoouuwwuuouuuuuuuo",
  "ouuuuuuuovvvwwuuuuwwuuuouuuuuuuo",
  ".ooooooo.ovvvwwwwwwuuuo.ooooooo.",
  "..........ovvvvwwuuuuo..........",
  "...........ovvvvuuuuo...........",
  "............ovvuuuuo............",
  "...........ouuouuouuo...........",
  "...........ouuouuouuo...........",
  "...........ouuoooouuo...........",
  "............oo....oo............",
];

// Half slime, half robot.
const CAST_LEFT = [
  "....oo.........orrro......",
  "...oVVo.....o...omo.......",
  "...oVVoo.ooovoooomoooo....",
  "...oVvvvoVVvvwwwwwwwwwo...",
  "....ovvvVVvvvpppppppppo...",
  ".....oVVVvvvvpppppppppo...",
  ".....oVVwwvvvpppppppppo...",
  "....oVVwwwwvvpppppppppo...",
  "....oVvwwwwvvppoooooppooo.",
  "....ovvwwoovvppoorroppommo",
  "..oovvvwwoovvppoooooppommo",
  ".ouuvvvvwwvvvpppppppppommo",
  ".ouuovvvvvvvvpppppppppommo",
  ".ouuovvvvvvvvpppppppppommo",
  ".ouuovvowoowoowowowoppommo",
  "..oo.ovoooooooooooooppooo.",
  ".....ovvvvvvvpppppppppo...",
  ".....oovvvvvvpppppppppo...",
  "....ouuuuvvvvoossoosso....",
  "....ouuuuooovoossoosso....",
  "....ouuuuo..o.osso.oo.....",
  ".....oooo......oo.........",
];

const CAST_RIGHT = [
  "....oo..........ooo.......",
  "...oVVo.....o..orrro......",
  "...oVVoo.ooovo..omo.......",
  "...oVvvvoVVvvoooomoooo....",
  "....ovvvVVvvvwwwwwwwwwo...",
  ".....oVVVvvvvpppppppppo...",
  ".....oVVwwvvvpppppppppo...",
  "....oVVwwwwvvpppppppppo...",
  "....oVvwwwwvvpppppppppo...",
  "....ovvwwoovvppoooooppooo.",
  "..oovvvwwoovvppoorroppommo",
  ".ouuvvvvwwvvvppoooooppommo",
  ".ouuovvvvvvvvpppppppppommo",
  ".ouuovvvvvvvvpppppppppommo",
  ".ouuovvowoowoowowowoppommo",
  "..oo.ovoooooooooooooppommo",
  ".....ovvvvvvvpppppppppooo.",
  "....ouuvvvvvvpppppppppo...",
  "....ouuuuvvvvoossoosso....",
  "....ouuuuooovoossoosso....",
  ".....oooo...o.ossoosso....",
  "...............oo..oo.....",
];

/** A row of the ClassCastException with its robot half, from column 13 on, switched off; its single teeth stay white. */
const powerDown = (row: string) =>
  row.slice(0, 13) +
  row
    .slice(13)
    .replaceAll("p", "s")
    .replaceAll("r", "m")
    .replace(/ww+/g, (run) => "m".repeat(run.length));

const NPE = NPE_FEET.map((feet) => [...NPE_BODY, ...feet]);
const BRUTE = BRUTE_FEET.map((feet) => [...BRUTE_BODY, ...feet]);
const CAST = [CAST_LEFT, CAST_RIGHT];

/** Pairs of pictures per kind, in the order entities/acts.ts reads: a CheckedException has no warning, so it repeats its walk. */
const MONSTERS: Record<Exclude<EnemyKind, EliteKind>, readonly (readonly string[])[]> = {
  npe: [...NPE, ...NPE.map(bite)],
  runtime: [BAT_DOWN, BAT_UP, BAT_FOLD, BAT_FOLD, ...BAT_DIVE],
  checked: [...BRUTE, ...BRUTE, ...BRUTE_RAM],
  factory: [...FACTORY, spit(FACTORY[0]), spit(FACTORY[1])],
  ioob: [EYE_DOWN, EYE_UP, redEye(EYE_DOWN), redEye(EYE_UP), squint(EYE_UP), squint(EYE_UP)],
  classcast: [
    ...CAST,
    ...CAST.map((rows) => rows.map(powerDown)),
    ...glitches(CAST_LEFT),
    ...casts(CAST_LEFT),
  ],
};

/** Bakes each exception as a texture keyed by its kind, and its death as `<kind>-death`. */
export function bakeExceptions(scene: Phaser.Scene) {
  for (const [kind, rows] of Object.entries(MONSTERS))
    if (!scene.textures.exists(kind)) {
      frames(scene, kind, rows.map(grid));
      frames(scene, `${kind}-death`, shatter(rows[0]));
    }
}
