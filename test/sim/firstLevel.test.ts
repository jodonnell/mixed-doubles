import { describe, expect, it } from "vitest"
import { FIRST_LEVEL, FIRST_LEVEL_SECTIONS } from "@/src/sim/firstLevel"
import { playAsPair } from "./pair"
import { randomBelow, seedRandom } from "@/src/sim/random"
import { TILE } from "@/src/sim/units"
import { play } from "./play"

describe("the first level", () => {
  it("can be finished by two players who work together", () => {
    const game = play(FIRST_LEVEL)
    playAsPair(game)
    expect(game.world.outcome).toEqual({ isWon: true })
  })

  it.each([
    [0, "step"],
    [1, "cannon"],
    [2, "split"],
    [3, "climb"],
  ] as const)("can be finished from checkpoint %i", (checkpoint, section) => {
    const game = play(FIRST_LEVEL, 0, checkpoint)
    playAsPair(game, section)
    expect(game.world.outcome).toEqual({ isWon: true })
  })

  /** Each starts at a checkpoint, and ends where the way needs both. */
  const together = [
    { checkpoint: null, section: "bridge", until: 10 },
    { checkpoint: 0, section: "step", until: 8 },
    { checkpoint: 2, section: "split", until: 28 },
    { checkpoint: 3, section: "climb", until: 7 },
  ] as const
  const cases = together.flatMap((each) => [
    { ...each, who: "jeff" as const },
    { ...each, who: "jacob" as const },
  ])
  it.each(cases)(
    "can't be passed by $who alone at the $section",
    ({ checkpoint, section, until, who }) => {
      const still = { ...FIRST_LEVEL, scroll: [] }
      const end = (FIRST_LEVEL_SECTIONS[section] + until) * TILE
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
              transform: chance(15),
              grab: chance(20),
            }
          }
          game.step({ [who]: held })
        }
        expect(game.world.players[who].x).toBeLessThan(end)
      }
    },
  )
})
