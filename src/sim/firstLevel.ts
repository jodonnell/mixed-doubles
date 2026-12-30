import { parseLevel, type Scroll } from "./level"
import { PIXEL } from "./units"

const HEIGHT = 11
/** A part of the level. Its first row goes on up to the top of the view. */
const section = (width: number, ...rows: readonly string[]) => {
  const top = rows[0]
  const picture = [
    ...Array.from({ length: HEIGHT - rows.length }, () => top),
    ...rows,
  ]
  if (picture.some((row) => row.length !== width)) {
    throw new Error(`A section's rows must be ${width} long`)
  }
  return picture
}

/**
 * The level from left to right. Each idea is shown once in safety, then again with a twist, and then with others.
 */
const SECTIONS = {
  start: section(
    18,
    "..................",
    "......A.G.........",
    "##################",
    "##################",
  ),
  /** Jumping, each for themselves. */
  hills: section(
    24,
    "........................",
    "...........###..........",
    "......###.......##......",
    "####................####",
    "####................####",
  ),
  /** Jeff is the way for Jacob, who pulls him over. */
  bridge: section(
    16,
    "................",
    "#####.....######",
    "#####.....######",
  ),
  /** Jacob is the way for Jeff, who pulls him up. */
  step: section(
    16,
    "................",
    "........########",
    "........########",
    "..K.....########",
    "################",
    "################",
  ),
  /** Nobody waits for anybody. */
  crumbling: section(
    24,
    "........................",
    "####xxxxxxx..xxxx###....",
    "####.............###....",
    "####.............######.",
    "####.............#######",
    "####.............#######",
  ),
  /** A shot can be jumped here, and the block gives cover. */
  cannon: section(
    20,
    "....................",
    "..K.....#........C..",
    "####################",
    "####################",
  ),
  /** And here it can't. */
  tunnel: section(
    20,
    "..##############....",
    "....................",
    "...............C....",
    "####################",
    "####################",
  ),
  /** One holds the gate, goes last, and has to be pulled through it. */
  gate: section(
    20,
    "..........###.......",
    "...........a........",
    ".....1.....a........",
    "####################",
    "####################",
  ),
  /** Jeff above and Jacob below, and each opens the gate of the other. */
  split: section(
    34,
    "....................#.............",
    "....................c.............",
    ".............2......c.............",
    "........####################......",
    "..............b...................",
    "..K...........b.......3...C.......",
    "##################################",
    "##################################",
  ),
  /** The bridge and the shield at once. */
  crossing: section(
    22,
    "..################....",
    "......................",
    ".................C....",
    "#######.....##########",
    "#######.....##########",
  ),
  /** Up, over, up again, and then down as it all falls apart. */
  climb: section(
    56,
    "........................................................",
    ".........................####xxxxxx.....................",
    ".........................####...........................",
    ".........................####........xxxxx..............",
    ".......######.....###########...........................",
    ".......######.....###########...............xxxxx.......",
    "..K....######.....###########...........................",
    "#############.....###########......................#####",
    "#############.....###########......................#####",
  ),
  /** It goes on for a whole view, for the finish to come into sight. */
  end: section(
    28,
    "............................",
    ".....F......................",
    "############################",
    "############################",
  ),
}

type SectionName = keyof typeof SECTIONS

const pictures = Object.entries(SECTIONS) as [SectionName, readonly string[]][]

/** The column in which each section starts. */
export const FIRST_LEVEL_SECTIONS = Object.fromEntries(
  pictures.map(([name], i) => [
    name,
    pictures
      .slice(0, i)
      .reduce((columns, [, rows]) => columns + rows[0].length, 0),
  ]),
) as Record<SectionName, number>

const drawing = Array.from({ length: HEIGHT }, (_, row) =>
  pictures.map(([, rows]) => rows[row]).join(""),
)

/** Time to think at what is new, and a fright after it. Players run at 4 pixels a step. */
const PACES: Record<SectionName, number> = {
  start: 1.2,
  hills: 1.4,
  bridge: 0.9,
  step: 0.7,
  crumbling: 1.9,
  cannon: 1.3,
  tunnel: 1,
  gate: 0.8,
  split: 0.7,
  crossing: 0.9,
  climb: 0.9,
  end: 2.2,
}
/** The last part of the climb is a race. */
const RACE = {
  from: FIRST_LEVEL_SECTIONS.climb + 27,
  speed: Math.round(2.2 * PIXEL),
}

const scroll: Scroll = [
  ...pictures.map(([name]) => ({
    from: FIRST_LEVEL_SECTIONS[name],
    speed: Math.round(PACES[name] * PIXEL),
  })),
  RACE,
].sort((a, b) => a.from - b.from)

export const FIRST_LEVEL = parseLevel(drawing, scroll)
