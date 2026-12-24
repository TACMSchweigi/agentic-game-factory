// The AbstractFactoryFactory: a hulk with chimneys for horns and {F} on its brow.
const HULK_SMOKE = [
  ["......m.......................m.....", "....mooo....................mooo...."],
  [".....m.........................m....", "....ooom....................omoo...."],
];

const HULK_HEAD = [
  "...oppppo..................oppppo...",
  "...oxxxxo..................oxxxxo...",
  "...oxxxxo..................oxxxxo...",
  "...oxxxxo...o.....o.....o..oxxxxo...",
  "...oxxxxo..oRo...oRo...oRo.oxxxxo...",
  "...oxxxxo.orro..orro..orro.oxxxxo...",
  "...oxxxxoorrro.orrro.orrro.oxxxxo...",
  "...oxxxxorrrroorrrroorrrroooxxxxo...",
  "..oRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRo..",
  "..orrroooooorrrrrrrrrrrroooooorrro..",
  "..orrrffffffrreereeereerffffffrrro..",
  "ooorrrfffoofrrerrerrrrerfoofffrrrooo",
  "xxxrrrfffoofreerreeerreefoofffrrrxxx",
  "xxxrrrfffoofrrerrerrrrerfoofffrrrxxx",
  "xxxrrrrrrrrrrreererrreerrrrrrrrrrxxx",
  "xxxrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrxxx",
  "xxxrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrxxx",
];

// Shut, then glowing just before it hatches.
const HULK_MOUTH = [
  [
    "xxxrrrrrwwwowwwowwwowwwowwworrrrrxxx",
    "xxxrrrrrowooowooowooowooowoorrrrrxxx",
    "xxxrrrrroooooooooooooooooooorrrrrxxx",
    "ooorrrrroooooooooooooooooooorrrrrooo",
    "..orrrrroooooooooooooooooooorrrrro..",
    "..orrrrroooooooooooooooooooorrrrro..",
    "..orrrrrowooowooowooowooowoorrrrro..",
    "..orrrrrwwwowwwowwwowwwowwworrrrro..",
  ],
  [
    "xxxrrrrrwwwywwwywwwywwwywwwyrrrrrxxx",
    "xxxrrrrrywyyywyyywyyywyyywyyrrrrrxxx",
    "xxxrrrrryyyffffffffffffffyyyrrrrrxxx",
    "ooorrrrryyyffffffffffffffyyyrrrrrooo",
    "..orrrrryyyffffffffffffffyyyrrrrro..",
    "..orrrrryyyffffffffffffffyyyrrrrro..",
    "..orrrrrywyyywyyywyyywyyywyyrrrrro..",
    "..orrrrrwwwywwwywwwywwwywwwyrrrrro..",
  ],
];

const HULK_CHIN = ["..orrrrrrrrrrrrrrrrrrrrrrrrrrrrrro..", "...ooxxxxxxxooooooooooooxxxxxxxoo..."];

const HULK_FEET = [
  [
    ".....ooooooo...........oxxxxxxxo....",
    "........................ooooooo.....",
    "....................................",
  ],
  [
    "....oxxxxxxxo...........ooooooo.....",
    ".....ooooooo........................",
    "....................................",
  ],
];

/** Two movement frames with the mouth shut, two with it glowing. */
export const FACTORY = HULK_MOUTH.flatMap((mouth) =>
  HULK_FEET.map((feet, frame) => [...HULK_SMOKE[frame], ...HULK_HEAD, ...mouth, ...HULK_CHIN, ...feet]),
);
