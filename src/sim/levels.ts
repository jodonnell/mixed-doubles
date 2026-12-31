import { parseLevel, type Level } from "./level"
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
 * World 1, level 1: bridge, shield and grab. Each idea is shown once in safety, then again with a twist, and then with others.
 */
const FIRST = {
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

/** Ladder, spring and glider: everything goes up, and over what is far too wide. */
const SECOND = {
  start: FIRST.start,
  /** Too high for the shield. */
  ladder: section(
    18,
    "..................",
    "..........########",
    "..........########",
    "..........########",
    "..........########",
    "..........########",
    "##################",
    "##################",
  ),
  /** Too high for the ladder. */
  spring: section(
    22,
    "......................",
    "..............########",
    "..............########",
    "..............########",
    "..............########",
    "..............########",
    "..K...........########",
    "######################",
    "######################",
  ),
  stairs: section(
    12,
    "............",
    "####........",
    "####........",
    "####........",
    "############",
    "############",
    "############",
    "############",
    "############",
  ),
  /** The spring throws Jacob up, and Jeff has to grab hold of the glider. */
  chasm: section(
    26,
    "..........................",
    "..K.......................",
    "########..................",
    "########..........########",
    "########..........########",
  ),
  /** The ladder again, but with a cannon at the top: the shield works up there too. */
  tower: section(
    30,
    "..............................",
    "...............C..............",
    "..........##########..........",
    "..........##########..........",
    "..........##########..........",
    "..........##########..........",
    "..K.......##########..........",
    "##############################",
    "##############################",
  ),
  /** And all of it at once, over spikes. */
  spikes: section(
    42,
    "..........................................",
    "...................######.................",
    "...................######.................",
    "...................######.................",
    "...................######.................",
    "...................######.................",
    "########.....################..........###",
    "########^^^^^################^^^^^^^^^^###",
    "##########################################",
  ),
  end: FIRST.end,
}

/** The ball, and then every form in one level, faster and faster. */
const THIRD = {
  start: FIRST.start,
  /** Jacob needs a run-up. */
  barrier: section(
    20,
    "..............###...",
    "...............w....",
    "...............w....",
    "...............w....",
    "...............w....",
    "...............w....",
    "...............w....",
    "...............w....",
    "...............w....",
    "####################",
    "####################",
  ),
  /** The bridge is a part of the run-up. */
  runUp: section(
    24,
    "............###.........",
    ".............w..........",
    ".............w..........",
    ".............w..........",
    ".............w..........",
    ".............w..........",
    ".............w..........",
    ".............w..........",
    "..K..........w..........",
    "########.....###########",
    "########^^^^^###########",
  ),
  ladder: SECOND.ladder,
  chasm: SECOND.chasm,
  tunnel: FIRST.tunnel,
  /** Up by the spring, and through the barrier at the top. */
  spring: section(
    34,
    "........................###.......",
    ".........................w........",
    ".........................w........",
    "............################......",
    "............################......",
    "............################......",
    "............################......",
    "............################......",
    "..K.........################......",
    "##################################",
    "##################################",
  ),
  /** Out of here. */
  sprint: section(
    34,
    "..................................",
    "######xxxxx..xxxxxx..xx###########",
    "######.................###########",
  ),
  end: FIRST.end,
}

type Paces<T> = Record<keyof T, number>

/** How far the view moves in a step, in pixels. Players run at 4. */
const join = <T extends Record<string, readonly string[]>>(
  name: string,
  sections: T,
  paces: Paces<T>,
  /** Where else the speed changes: how far into which section. */
  races: readonly Readonly<{
    section: keyof T
    column: number
    pace: number
  }>[] = [],
) => {
  const names = Object.keys(sections) as (keyof T)[]
  const starts = {} as Record<keyof T, number>
  let columns = 0
  for (const each of names) {
    starts[each] = columns
    columns += sections[each][0].length
  }
  const scroll = [
    ...names.map((each) => ({ from: starts[each], pace: paces[each] })),
    ...races.map(({ section: each, column, pace }) => ({
      from: starts[each] + column,
      pace,
    })),
  ]
    .sort((a, b) => a.from - b.from)
    .map(({ from, pace }) => ({ from, speed: Math.round(pace * PIXEL) }))
  const rows = Array.from({ length: HEIGHT }, (_, row) =>
    names.map((each) => sections[each][row]).join(""),
  )
  return { name, level: parseLevel(rows, scroll), starts }
}

/** Time to think at what is new, and a fright after it. */
export const LEVEL_1 = join(
  "The Overgrowth",
  FIRST,
  {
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
  },
  [{ section: "climb", column: 27, pace: 2.2 }],
)
export const LEVEL_2 = join("The High Road", SECOND, {
  start: 1.2,
  ladder: 0.8,
  spring: 0.8,
  stairs: 1.4,
  chasm: 0.8,
  tower: 0.8,
  spikes: 0.9,
  end: 2.2,
})
export const LEVEL_3 = join("Panic Morph", THIRD, {
  start: 1.2,
  barrier: 0.9,
  runUp: 0.8,
  ladder: 1,
  chasm: 1,
  tunnel: 1,
  spring: 1,
  sprint: 2.4,
  end: 2.6,
})

/** In the order in which they are played. */
export const LEVELS: readonly Level[] = [LEVEL_1, LEVEL_2, LEVEL_3].map(
  ({ level }) => level,
)
