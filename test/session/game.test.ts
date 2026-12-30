import { describe, expect, it } from "vitest"
import { createGame } from "@/src/session/game"
import { NO_BUTTONS } from "@/src/sim/buttons"
import { parseLevel } from "@/src/sim/level"

const level = parseLevel(["............", "..A..G......", "############"], 1)
const read = () => ({ jeff: { ...NO_BUTTONS, right: true }, jacob: NO_BUTTONS })

describe("a game", () => {
  it("keeps the world of the step before, to draw between the two", () => {
    const game = createGame(level, read)
    game.step()
    const first = game.current()
    game.step()
    expect(game.previous()).toBe(first)
    expect(game.current().players.jeff.x).toBeGreaterThan(first.players.jeff.x)
  })

  it("starts over at once", () => {
    const game = createGame(level, read)
    const start = game.current()
    game.step()
    game.step()
    game.restart()
    expect(game.current()).toEqual(start)
    expect(game.previous()).toEqual(start)
  })
})
