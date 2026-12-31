import { COLOSSUS } from "@/src/sim/levels/colossus"
import { HANGING_OUT } from "@/src/sim/levels/hangingOut"
import { HEADS_UP } from "@/src/sim/levels/headsUp"
import { HIGH_ROAD } from "@/src/sim/levels/highRoad"
import { MIND_THE_GAP } from "@/src/sim/levels/mindTheGap"
import { PANIC_MORPH } from "@/src/sim/levels/panicMorph"
import { createPair, SHIELD, type Game } from "./moves"

type Pair = ReturnType<typeof createPair>

/** How each section is passed. `at` is where it starts. */
type Solution = (pair: Pair, at: number) => void

const GAP: Record<keyof typeof MIND_THE_GAP.starts, Solution> = {
  start: (pair, at) => pair.both(at + 16),
  hills: (pair, at) => pair.both(at + 21),
  bridge: (pair, at) => pair.bridge(at + 5),
  step: (pair, at) => pair.climb(at + 8),
  crumbling: (pair, at) => pair.both(at + 21),
  cannon: (pair, at) => pair.both(at + 18),
  tunnel(pair, at) {
    pair.both(at + 1)
    pair.shield(at + 8)
    pair.pull("jacob", { jacob: SHIELD })
    pair.shield(at + 15.8)
    pair.pull("jacob", { jacob: SHIELD })
  },
  gate(pair, at) {
    pair.both(at + 5.4)
    pair.run({ jacob: at + 12.6 })
    pair.pull("jacob")
  },
  split(pair, at) {
    pair.lift(at + 8)
    pair.run({ jeff: at + 13.4 })
    pair.run({ jacob: at + 13 })
    // The cannon has a clear shot now.
    pair.shield(at + 15.6)
    pair.shield(at + 22.4, { right: true })
    pair.run({ jeff: at + 21.8 }, { jacob: SHIELD })
    pair.shield(at + 27)
    pair.both(at + 29)
  },
  crossing(pair, at) {
    pair.bridge(at + 7, true)
    pair.shield(at + 17.8)
    pair.pull("jacob", { jacob: SHIELD })
  },
  climb(pair, at) {
    pair.climb(at + 7)
    pair.bridge(at + 13)
    pair.climb(at + 25)
    pair.both(at + 52)
  },
  end: (pair, at) => pair.both(at + 6),
}

const UP: Record<keyof typeof HEADS_UP.starts, Solution> = {
  start: GAP.start,
  overhangs: (pair, at) => pair.both(at + 20),
  cave(pair, at) {
    pair.both(at + 3)
    pair.huddle(at + 23)
  },
  bridge(pair, at) {
    pair.both(at + 6.4)
    pair.shield(at + 13.6, { y: true })
    pair.pull("jacob", { jacob: SHIELD })
  },
  cliff(pair, at) {
    pair.climb(at + 8)
    pair.climb(at + 19)
  },
  slide: (pair, at) => pair.both(at + 21),
  split(pair, at) {
    pair.lift(at + 8)
    pair.shield(at + 21.4)
    pair.run({ jeff: at + 25.4 })
    pair.run({ jacob: at + 27 })
    pair.both(at + 30)
  },
  gauntlet(pair, at) {
    pair.both(at + 3)
    pair.huddle(at + 23.8)
    pair.shield(at + 26.4)
    pair.pull("jacob", { jacob: SHIELD })
  },
  summit(pair, at) {
    pair.both(at + 6.4)
    pair.shield(at + 12.6, { y: true })
    pair.pull("jacob", { jacob: SHIELD })
    pair.huddle(at + 17)
    pair.climb(at + 20)
    pair.both(at + 45)
  },
  end: GAP.end,
}

const ROAD: Record<keyof typeof HIGH_ROAD.starts, Solution> = {
  start: GAP.start,
  ladder(pair, at) {
    pair.ladder(at + 10, 4)
    pair.both(at + 16)
  },
  spring(pair, at) {
    pair.spring(at + 14)
    pair.both(at + 20)
  },
  stairs: (pair, at) => pair.both(at + 10),
  chasm(pair, at) {
    pair.glide(at + 8, at + 18.5)
    pair.both(at + 24)
  },
  tower(pair, at) {
    pair.ladder(at + 10, 4, true)
    pair.shield(at + 13, { x: true })
    pair.pull("jacob", { jacob: SHIELD })
    pair.shield(at + 16.2)
    pair.pull("jacob", { jacob: SHIELD })
    pair.both(at + 27)
  },
  spikes(pair, at) {
    pair.bridge(at + 8)
    pair.spring(at + 19)
    pair.both(at + 26)
    pair.glide(at + 29, at + 39.5)
  },
  end: GAP.end,
}

const HANGING: Record<keyof typeof HANGING_OUT.starts, Solution> = {
  start: GAP.start,
  vine(pair, at) {
    pair.vine(at + 9, 4)
    pair.both(at + 16)
  },
  steps: (pair, at) => pair.both(at + 12.6),
  highVine(pair, at) {
    pair.vine(at + 10, 3, true)
    pair.both(at + 18)
  },
  broken(pair, at) {
    pair.bridge(at + 7)
    pair.bridge(at + 16)
    pair.both(at + 25)
  },
  swing(pair, at) {
    pair.both(at + 6)
    pair.run({ jacob: at + 7.4 })
    pair.swing(at + 8, [at + 9, at + 12], at + 14.1)
    pair.pull("jeff")
    pair.both(at + 22)
  },
  cave(pair, at) {
    pair.both(at + 3)
    pair.huddle(at + 9.2)
    pair.vine(at + 10, 3, true)
    pair.huddle(at + 24)
    pair.both(at + 28)
  },
  tower(pair, at) {
    pair.ladder(at + 8, 4)
    pair.vine(at + 16, 2)
    pair.carry(at + 24, at + 32.2)
    pair.both(at + 38)
  },
  split(pair, at) {
    pair.vineUp(at + 7, 4, false, true)
    pair.swing(at + 13, [at + 14, at + 16], at + 18.1, { jacob: SHIELD })
    pair.shield(at + 24.4)
    pair.run({ jeff: at + 27.4 })
    pair.run({ jacob: at + 29 })
    pair.both(at + 36)
  },
  ruins(pair, at) {
    pair.bridge(at + 7)
    pair.both(at + 25)
    pair.vine(at + 30, 4)
    pair.both(at + 55)
  },
  end: GAP.end,
}

const PANIC: Record<keyof typeof PANIC_MORPH.starts, Solution> = {
  start: GAP.start,
  barrier(pair, at) {
    pair.smash(at + 15)
    pair.both(at + 18)
  },
  runUp(pair, at) {
    pair.run({ jeff: at + 7.4, jacob: at + 2 })
    pair.smash(at + 13, { y: true })
    pair.back(at + 14.2, { y: true })
    pair.pull("jacob")
    pair.both(at + 21)
  },
  ladder: ROAD.ladder,
  chasm: ROAD.chasm,
  tunnel: GAP.tunnel,
  spring(pair, at) {
    pair.spring(at + 12)
    pair.smash(at + 25)
    pair.both(at + 32)
  },
  sprint(pair, at) {
    pair.both(at + 26)
  },
  end: GAP.end,
}

const BOSS: Record<keyof typeof COLOSSUS.starts, Solution> = {
  start: GAP.start,
  fist: (pair, at) => pair.both(at + 30),
  tunnel(pair, at) {
    pair.both(at + 3)
    pair.retreat(at + 28)
    pair.both(at + 30)
  },
  pillar: PANIC.runUp,
  crumbling: (pair, at) => pair.both(at + 27),
  tower(pair, at) {
    pair.ladder(at + 10, 5)
    pair.vineUp(at + 17, 2, true)
    pair.run({ jeff: at + 21.4 })
    pair.run({ jacob: at + 26 }, {})
    pair.both(at + 34)
  },
  hail(pair, at) {
    pair.both(at + 3)
    pair.huddle(at + 31)
  },
  spring: PANIC.spring,
  sprint: PANIC.sprint,
  chasm(pair, at) {
    pair.glide(at + 8, at + 18.5)
    pair.both(at + 44)
  },
  end: GAP.end,
}

const LEVELS = [
  { ...MIND_THE_GAP, solutions: GAP },
  { ...HEADS_UP, solutions: UP },
  { ...HIGH_ROAD, solutions: ROAD },
  { ...HANGING_OUT, solutions: HANGING },
  { ...PANIC_MORPH, solutions: PANIC },
  { ...COLOSSUS, solutions: BOSS },
]

/** Plays a level, from the start of a section or all of it. */
export const playAsPair = (game: Game, from = "start") => {
  const known = LEVELS.find(({ level }) => level === game.level)
  if (!known) throw new Error("They don't know this level")
  const pair = createPair(game)
  const starts: Record<string, number> = known.starts
  const solutions: Record<string, Solution> = known.solutions
  const names = Object.keys(starts)
  for (const name of names.slice(names.indexOf(from))) {
    try {
      solutions[name](pair, starts[name])
    } catch (error) {
      throw new Error(`In "${name}": ${String(error)}`, { cause: error })
    }
  }
}
