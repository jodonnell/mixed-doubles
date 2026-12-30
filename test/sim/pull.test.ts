import { describe, expect, it } from "vitest"
import { REACH } from "@/src/sim/pull"
import { TILE } from "@/src/sim/units"
import type { World } from "@/src/sim/world"
import { play } from "./play"

const PIT = [
  "....................",
  "....................",
  "...G.A..............",
  "######.....#########",
]
const FAR_SIDE = 11 * TILE

/** Jacob has just crossed Jeff's bridge. */
const crossed = () => {
  const game = play(PIT)
  game.until(({ players }) => players.jacob.x > FAR_SIDE + TILE / 2, {
    jeff: { transform: true },
    jacob: { right: true },
  })
  return game
}
const isTogether = ({ players: { jeff, jacob } }: World) =>
  [jeff, jacob].every((each) => each.isGrounded && !each.isPulled) &&
  Math.abs(jeff.x - jacob.x) < TILE

describe("grabbing the other player", () => {
  it("brings Jeff over the pit that he was the bridge for", () => {
    const game = crossed()
    game.step({ jeff: { transform: true }, jacob: { grab: true } })
    expect(game.world.players.jeff.isTransformed).toBe(false)
    game.until(isTogether)
    expect(game.world.players.jeff.x).toBeGreaterThan(FAR_SIDE)
    expect(game.world.outcome).toBeNull()
  })

  it("works the other way round too", () => {
    const game = play(["............", "A.....G.....", "############"])
    const before = game.world.players.jeff.x
    game.step({ jeff: { grab: true } })
    game.until(isTogether)
    expect(game.world.players.jacob.x).toBe(before)
  })

  it("saves a player who is falling", () => {
    const game = play(PIT)
    game.until(({ players }) => players.jeff.y > 3 * TILE, {
      jeff: { right: true },
    })
    game.step({ jacob: { grab: true } })
    game.until(isTogether)
    expect(game.world.outcome).toBeNull()
  })

  it("doesn't reach too far", () => {
    const tiles = Math.ceil(REACH / TILE) + 1
    const game = play([
      ".".repeat(tiles + 1),
      `A${".".repeat(tiles - 1)}G`,
      "#".repeat(tiles + 1),
    ])
    game.step({ jacob: { grab: true } })
    expect(game.world.players.jeff.isPulled).toBe(false)
  })

  it("needs ground to stand on", () => {
    const game = crossed()
    game.step({ jeff: { transform: true }, jacob: { jump: true } })
    game.step({ jeff: { transform: true }, jacob: { grab: true } })
    expect(game.world.players.jeff.isPulled).toBe(false)
  })

  it("can't be done as a bridge", () => {
    const game = play(PIT)
    game.step({ jeff: { transform: true } })
    game.step({ jeff: { transform: true, grab: true } })
    expect(game.world.players.jacob.isPulled).toBe(false)
  })

  it("can be done from behind the shield", () => {
    const game = play(["............", "A.....G.....", "############"])
    game.step({ jacob: { transform: true } })
    game.step({ jacob: { transform: true, grab: true } })
    expect(game.world.players.jeff.isPulled).toBe(true)
  })

  it("happens once for each press", () => {
    const game = crossed()
    const held = { jacob: { grab: true } }
    game.step(held)
    game.until(isTogether, held)
    game.step(held)
    expect(game.world.players.jeff.isPulled).toBe(false)
  })

  it("pulls only one of them if both grab at once", () => {
    const game = play(["............", "A.....G.....", "############"])
    game.step({ jeff: { grab: true }, jacob: { grab: true } })
    const { jeff, jacob } = game.world.players
    expect([jeff.isPulled, jacob.isPulled].filter(Boolean)).toHaveLength(1)
  })
})
