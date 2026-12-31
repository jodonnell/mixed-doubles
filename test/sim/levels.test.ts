import { describe, expect, it } from "vitest"
import { LEVEL_1, LEVEL_2, LEVEL_3 } from "@/src/sim/levels"
import { playAsPair } from "./pair"
import { randomBelow, seedRandom } from "@/src/sim/random"
import { TILE } from "@/src/sim/units"
import { play } from "./play"

/** Every checkpoint, by the section that it is in. */
const checkpoints = [LEVEL_1, LEVEL_2, LEVEL_3].flatMap(
  ({ name, level, starts }) =>
    level.checkpoints.map(({ x }, checkpoint) => ({
      name,
      level,
      checkpoint,
      section: Object.entries(starts).findLast(
        ([, start]) => start * TILE <= x,
      )?.[0],
    })),
)

describe("the levels", () => {
  it.each([LEVEL_1, LEVEL_2, LEVEL_3])(
    "can be finished by two who work together: $name",
    ({ level }) => {
      const game = play(level)
      playAsPair(game)
      expect(game.world.outcome).toEqual({ isWon: true })
    },
  )

  it.each(checkpoints)(
    "can be finished from a checkpoint: $name, $section",
    ({ level, checkpoint, section }) => {
      const game = play(level, 0, checkpoint)
      playAsPair(game, section)
      expect(game.world.outcome).toEqual({ isWon: true })
    },
  )

  /** Each starts at a checkpoint, and ends where the way needs both. */
  const together = [
    { of: LEVEL_1, checkpoint: null, end: LEVEL_1.starts.bridge + 10 },
    { of: LEVEL_1, checkpoint: 0, end: LEVEL_1.starts.step + 8 },
    { of: LEVEL_1, checkpoint: 2, end: LEVEL_1.starts.split + 28 },
    { of: LEVEL_1, checkpoint: 3, end: LEVEL_1.starts.climb + 7 },
    { of: LEVEL_2, checkpoint: null, end: LEVEL_2.starts.ladder + 10 },
    { of: LEVEL_2, checkpoint: 0, end: LEVEL_2.starts.spring + 14 },
    { of: LEVEL_2, checkpoint: 1, end: LEVEL_2.starts.chasm + 18 },
    { of: LEVEL_2, checkpoint: 2, end: LEVEL_2.starts.tower + 10 },
    { of: LEVEL_3, checkpoint: 0, end: LEVEL_3.starts.runUp + 13 },
  ]
  const cases = together.flatMap((each) => [
    { ...each, who: "jeff" as const },
    { ...each, who: "jacob" as const },
  ])
  it.each(cases)(
    "can't be passed by $who alone: $of.name up to column $end",
    ({ of, checkpoint, end, who }) => {
      const still = { ...of.level, scroll: [] }
      let random = seedRandom(1)
      const chance = (percent: number) => {
        const drawn = randomBelow(random, 100)
        random = drawn.random
        return drawn.value < percent
      }
      for (let i = 0; i < 12; i += 1) {
        const game = play(still, 0, checkpoint)
        let held = {}
        for (let at = 0; at < 500 && !game.world.outcome; at += 1) {
          if (at % 12 === 0) {
            held = {
              right: chance(80),
              left: chance(15),
              jump: chance(60),
              x: chance(15),
              y: chance(15),
              b: chance(15),
              grab: chance(20),
            }
          }
          game.step({ [who]: held })
        }
        expect(game.world.players[who].x).toBeLessThan(end * TILE)
      }
    },
  )
})
