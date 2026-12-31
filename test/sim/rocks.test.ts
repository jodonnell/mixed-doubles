import { describe, expect, it } from "vitest"
import { ROCK_STEPS, shakingOf } from "@/src/sim/rocks"
import { TILE } from "@/src/sim/units"
import type { World } from "@/src/sim/world"
import { play } from "./play"

/** A rock hangs over somebody's head. */
const CAVE = [
  "############",
  "....r.......",
  "............",
  "............",
  "............",
  "G...A.......",
  "############",
]
/** The same place, with both of them somewhere else in it. */
const standing = (floor: string) => [...CAVE.slice(0, 5), floor, CAVE[6]]

describe("a falling rock", () => {
  it("shakes first, for long enough to get out of the way", () => {
    const game = play(CAVE)
    const [spot] = game.level.rocks
    let warned = 0
    while (game.world.rocks.length === 0) {
      expect(game.world.step).toBeLessThan(2 * ROCK_STEPS)
      if (shakingOf(spot, game.world.step) > 0) warned += 1
      game.step()
    }
    const { x } = game.world.players.jeff
    game.hold(warned, { jeff: { right: true } })
    expect(warned).toBeGreaterThan(0)
    expect(game.world.players.jeff.x).toBeGreaterThan(x + 2 * TILE)
    expect(game.world.outcome).toBeNull()
  })

  it("ends the game for whoever stays below", () => {
    const game = play(CAVE)
    game.until(({ outcome }) => outcome !== null)
    expect(game.world.outcome).toEqual({
      isWon: false,
      who: "jeff",
      how: "rock",
    })
  })

  it("breaks on the ground, and another one falls later", () => {
    const game = play(standing("G........A.."))
    const falls = ({ rocks }: World) => rocks.length === 1
    const isGone = ({ rocks }: World) => rocks.length === 0
    game.until(falls)
    game.until(isGone)
    game.until(falls)
    expect(game.world.outcome).toBeNull()
  })

  it("is stopped by Jacob's shield", () => {
    const game = play(standing("A...G......."))
    game.hold(3 * ROCK_STEPS, { jacob: { x: true } })
    expect(game.world.outcome).toBeNull()
  })

  it("spares Jeff if he is close behind the shield", () => {
    const game = play(standing("...AG......."))
    game.hold(3 * ROCK_STEPS, { jacob: { x: true } })
    expect(game.world.outcome).toBeNull()
  })

  it("breaks on a bridge, which it doesn't hurt", () => {
    const game = play(CAVE)
    game.hold(3 * ROCK_STEPS, { jeff: { y: true } })
    expect(game.world.outcome).toBeNull()
  })

  it("doesn't fall where nobody can see it", () => {
    const far = CAVE.map((row) =>
      row.startsWith("#")
        ? "#".repeat(60)
        : row.replace("r", ".").padEnd(60, "."),
    )
    const game = play(
      far.map((row, i) => (i === 1 ? `${row.slice(0, -4)}r...` : row)),
    )
    for (let i = 0; i < 2 * ROCK_STEPS; i += 1) {
      game.step()
      expect(game.world.rocks).toEqual([])
    }
  })
})
