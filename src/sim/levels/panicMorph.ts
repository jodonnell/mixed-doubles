import { ROAD_SECTIONS } from "./highRoad"
import { join, section } from "./join"
import { GAP_SECTIONS } from "./mindTheGap"

/** The ball, and then every form in one level, faster and faster. */
export const PANIC_SECTIONS = {
  start: GAP_SECTIONS.start,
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
  ladder: ROAD_SECTIONS.ladder,
  chasm: ROAD_SECTIONS.chasm,
  tunnel: GAP_SECTIONS.tunnel,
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
  end: GAP_SECTIONS.end,
}

export const PANIC_MORPH = join("Panic Morph", PANIC_SECTIONS, {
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
