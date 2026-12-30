import { expect, it } from "vitest"
import { FIRST_LEVEL, FIRST_SCROLL_SPEED } from "@/src/sim/firstLevel"
import { playAsPair } from "./pair"
import { play } from "./play"

it("can be finished by two players who work together", () => {
  const game = play(FIRST_LEVEL, FIRST_SCROLL_SPEED)
  playAsPair(game)
  expect(game.world.outcome).toEqual({ isWon: true })
})
