import { describe, expect, it } from "vitest"
import { TILE } from "@/src/sim/units"
import type { World } from "@/src/sim/world"
import { play } from "./play"

/** A pit of five tiles, with Jeff at its edge. */
const PIT = [
  "....................",
  "....................",
  "...G.A..............",
  "######.....#########",
]
const FLOOR = 3 * TILE
const FAR_SIDE = 11 * TILE

const isAcross = ({ players }: World) =>
  players.jacob.isGrounded && players.jacob.x > FAR_SIDE

describe("a wide pit", () => {
  it.each(["jeff", "jacob"] as const)("can't be jumped by %s", (who) => {
    // From every place near the edge that a jump can start from
    for (let wait = 0; wait < 60; wait += 1) {
      const game = play(PIT)
      game.hold(wait, { [who]: { right: true } })
      if (game.world.outcome) break
      game.hold(100, { [who]: { right: true, jump: true } })
      expect(game.world.players[who].x).toBeLessThan(FAR_SIDE)
    }
  })
})

describe("Jeff's bridge", () => {
  it("carries Jacob across, and leaves Jeff behind", () => {
    const game = play(PIT)
    const before = game.world.players.jeff.x
    game.until(isAcross, {
      jeff: { transform: true },
      jacob: { right: true },
    })
    expect(game.world.players.jacob.y).toBe(FLOOR)
    expect(game.world.players.jeff.x).toBe(before)
  })

  it("can't run or jump", () => {
    const game = play(PIT)
    game.step({ jeff: { transform: true } })
    const before = game.world.players.jeff
    game.hold(20, { jeff: { transform: true, left: true, jump: true } })
    const { x, y } = game.world.players.jeff
    expect({ x, y }).toEqual({ x: before.x, y: before.y })
  })

  it("drops Jacob when Jeff lets go", () => {
    const game = play(PIT)
    game.until(({ players }) => players.jacob.x > 7 * TILE, {
      jeff: { transform: true },
      jacob: { right: true },
    })
    game.until(({ outcome }) => outcome !== null)
    expect(game.world.outcome).toMatchObject({ who: "jacob", how: "fall" })
  })

  it("points the way that Jeff last ran", () => {
    const game = play([
      "....................",
      "...............A..G.",
      "#########.....######",
    ])
    game.until(({ players }) => players.jeff.x < 15 * TILE, {
      jeff: { left: true },
    })
    game.until(({ players }) => players.jacob.x < 9 * TILE, {
      jeff: { transform: true },
      jacob: { left: true },
    })
    expect(game.world.players.jacob.y).toBe(2 * TILE)
  })

  it("can be jumped up through from below", () => {
    const game = play([
      "............",
      "............",
      "............",
      "..A.........",
      "###.G.......",
      "############",
    ])
    game.step({ jeff: { transform: true } })
    game.step({ jeff: { transform: true }, jacob: { jump: true } })
    game.until(({ players }) => players.jacob.isGrounded, {
      jeff: { transform: true },
      jacob: { jump: true },
    })
    expect(game.world.players.jacob.y).toBe(4 * TILE)
  })

  it("needs ground to stand on", () => {
    const game = play(PIT)
    game.step({ jeff: { jump: true } })
    game.step({ jeff: { transform: true } })
    expect(game.world.players.jeff.isTransformed).toBe(false)
  })
})
