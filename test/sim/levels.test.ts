import { describe, expect, it } from "vitest"
import { WORLD } from "@/src/sim/levels"
import { COLOSSUS } from "@/src/sim/levels/colossus"
import { HANGING_OUT } from "@/src/sim/levels/hangingOut"
import { HEADS_UP } from "@/src/sim/levels/headsUp"
import { HIGH_ROAD } from "@/src/sim/levels/highRoad"
import { MIND_THE_GAP } from "@/src/sim/levels/mindTheGap"
import { PANIC_MORPH } from "@/src/sim/levels/panicMorph"
import { playAsPair } from "./pair"
import { randomBelow, seedRandom } from "@/src/sim/random"
import { TILE } from "@/src/sim/units"
import { play } from "./play"

/** Every checkpoint, by the section that it is in. */
const checkpoints = WORLD.flatMap(({ name, level, starts }) =>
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
  it.each(WORLD)(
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

  it("has the Colossus attack in both ways, and hit three times before he falls", () => {
    const game = play(COLOSSUS.level)
    const attacks = new Set<string>()
    const { step } = game
    game.step = (held) => {
      step(held)
      const attack = game.world.colossus?.attack
      if (attack) attacks.add(`${attack.kind} at ${attack.at.x}`)
    }
    playAsPair(game)
    const count = (kind: string) =>
      [...attacks].filter((each) => each.startsWith(kind)).length
    expect(count("fist")).toBeGreaterThan(2)
    expect(count("throw")).toBeGreaterThan(1)
    expect(game.world.colossus?.hits).toHaveLength(3)
    expect(game.world.colossus?.fallenAt).not.toBeNull()
  })

  /** Each starts at a checkpoint, and ends where the way needs both. */
  const together = [
    {
      of: MIND_THE_GAP,
      checkpoint: null,
      end: MIND_THE_GAP.starts.bridge + 10,
    },
    { of: MIND_THE_GAP, checkpoint: 0, end: MIND_THE_GAP.starts.step + 8 },
    { of: MIND_THE_GAP, checkpoint: 2, end: MIND_THE_GAP.starts.split + 28 },
    { of: MIND_THE_GAP, checkpoint: 3, end: MIND_THE_GAP.starts.climb + 7 },
    { of: HEADS_UP, checkpoint: 0, end: HEADS_UP.starts.bridge + 12 },
    { of: HEADS_UP, checkpoint: 1, end: HEADS_UP.starts.cliff + 8 },
    { of: HEADS_UP, checkpoint: 2, end: HEADS_UP.starts.split + 25 },
    { of: HEADS_UP, checkpoint: 4, end: HEADS_UP.starts.summit + 12 },
    { of: HIGH_ROAD, checkpoint: null, end: HIGH_ROAD.starts.ladder + 10 },
    { of: HIGH_ROAD, checkpoint: 0, end: HIGH_ROAD.starts.spring + 14 },
    { of: HIGH_ROAD, checkpoint: 1, end: HIGH_ROAD.starts.chasm + 18 },
    { of: HIGH_ROAD, checkpoint: 2, end: HIGH_ROAD.starts.tower + 10 },
    { of: HANGING_OUT, checkpoint: 0, end: HANGING_OUT.starts.highVine + 11 },
    { of: HANGING_OUT, checkpoint: 2, end: HANGING_OUT.starts.cave + 11 },
    { of: HANGING_OUT, checkpoint: 3, end: HANGING_OUT.starts.tower + 8 },
    { of: HANGING_OUT, checkpoint: 4, end: HANGING_OUT.starts.split + 27 },
    { of: HANGING_OUT, checkpoint: 5, end: HANGING_OUT.starts.ruins + 12 },
    { of: PANIC_MORPH, checkpoint: 0, end: PANIC_MORPH.starts.runUp + 13 },
    { of: COLOSSUS, checkpoint: 1, end: COLOSSUS.starts.pillar + 13 },
    { of: COLOSSUS, checkpoint: 2, end: COLOSSUS.starts.tower + 10 },
    { of: COLOSSUS, checkpoint: 4, end: COLOSSUS.starts.spring + 12 },
    { of: COLOSSUS, checkpoint: 5, end: COLOSSUS.starts.chasm + 18 },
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
