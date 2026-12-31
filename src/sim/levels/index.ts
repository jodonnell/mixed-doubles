import type { Level } from "@/src/sim/level"
import { HANGING_OUT } from "./hangingOut"
import { HEADS_UP } from "./headsUp"
import { HIGH_ROAD } from "./highRoad"
import { MIND_THE_GAP } from "./mindTheGap"
import { PANIC_MORPH } from "./panicMorph"

/** World 1, The Overgrowth, in the order in which it is played. */
export const WORLD = [
  MIND_THE_GAP,
  HEADS_UP,
  HIGH_ROAD,
  HANGING_OUT,
  PANIC_MORPH,
] as const

export const LEVELS: readonly Level[] = WORLD.map(({ level }) => level)
