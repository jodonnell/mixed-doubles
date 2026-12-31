import type { Level } from "@/src/sim/level"
import { COLOSSUS } from "./colossus"
import { HANGING_OUT } from "./hangingOut"
import { HEADS_UP } from "./headsUp"
import { HIGH_ROAD } from "./highRoad"
import { MIND_THE_GAP } from "./mindTheGap"
import { PANIC_MORPH } from "./panicMorph"

/** World 1, The Overgrowth, in the order in which it is played. The last one is the boss. */
export const WORLD = [
  MIND_THE_GAP,
  HEADS_UP,
  HIGH_ROAD,
  HANGING_OUT,
  PANIC_MORPH,
  COLOSSUS,
] as const

export const LEVELS: readonly Level[] = WORLD.map(({ level }) => level)
