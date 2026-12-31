import { ROAD_SECTIONS } from "./highRoad"
import { join, section } from "./join"
import { GAP_SECTIONS } from "./mindTheGap"
import { PANIC_SECTIONS } from "./panicMorph"

/**
 * The boss. He comes from the left, through what is left of a castle. The ruins come down on
 * him three times: by the ball, by a switch, and by the ball again. Then he can't follow.
 */
const COLOSSUS_SECTIONS = {
  start: GAP_SECTIONS.start,
  /** His fist, with room to get away. */
  fist: section(
    32,
    "................................",
    "................................",
    "......!..#.....!.....#.....!....",
    "################################",
    "################################",
  ),
  /** What he throws can't be jumped in here. Jacob has to look back. It ends at the block. */
  tunnel: section(
    32,
    ".....######################.....",
    "................................",
    "..K.....>.....>.....>........#..",
    "################################",
    "################################",
  ),
  /** Over the bridge, and through what holds the ruins up. */
  pillar: PANIC_SECTIONS.runUp,
  crumbling: section(
    30,
    "..............................",
    "..............................",
    "..........#####...............",
    ".....xxxx.#####.xxxx..........",
    "####......#####...............",
    "####......#####.......########",
    "####......#####.......########",
  ),
  /** Jacob goes first, and then Jeff does, up to the switch. */
  tower: section(
    36,
    ".................v..................",
    ".................v...1..............",
    "..................########..........",
    "........................a...........",
    "........................a...........",
    "..........##################........",
    "..........##################........",
    "..........##################........",
    "..K.......##################........",
    "####################################",
    "####################################",
  ),
  /** His fist and falling rocks, under one shield. */
  hail: section(
    34,
    "....#####......#####......####....",
    "......r.r.......r.r.......r.r.....",
    "..................................",
    "..................................",
    "..................................",
    "..................................",
    "..................................",
    "..................................",
    "..K.........!..........!..........",
    "##################################",
    "##################################",
  ),
  /** Up by the spring, and through the last pillar. */
  spring: PANIC_SECTIONS.spring,
  /** He is angry now. */
  sprint: PANIC_SECTIONS.sprint,
  /** And he is too heavy for this one. */
  chasm: section(
    46,
    "..............................................",
    "..K.....E.....................................",
    "########......................................",
    "########..........############################",
    "########..........############################",
  ),
  end: ROAD_SECTIONS.end,
}

export const COLOSSUS = join("The Colossus", COLOSSUS_SECTIONS, {
  start: 1.2,
  fist: 1,
  tunnel: 0.8,
  pillar: 0.8,
  crumbling: 1.5,
  tower: 0.7,
  hail: 0.8,
  spring: 0.9,
  sprint: 2,
  chasm: 0.8,
  end: 1.6,
})
