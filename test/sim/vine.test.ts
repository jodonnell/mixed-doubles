import { describe, expect, it } from "vitest"
import { TILE } from "@/src/sim/units"
import type { World } from "@/src/sim/world"
import { play } from "./play"

/** Too high to jump, with a vine down its side to a row. */
const cliff = (end: number, start = ".A...G.") =>
  Array.from({ length: 10 }, (_, row) => {
    if (row === 9) return "################"
    const left = row === 8 ? start : "......."
    const vine = row >= 2 && row < end ? "v" : "."
    return `${left}${vine}${row < 3 ? "........" : "########"}`
  })
const TOP = 3 * TILE

const isUp = ({ players }: World) =>
  players.jeff.isGrounded && players.jeff.y === TOP

const climbUp = (game: ReturnType<typeof play>, held = {}) => {
  game.until(({ players }) => players.jeff.x > 7.3 * TILE, {
    jeff: { right: true },
    ...held,
  })
  game.until(({ players }) => players.jeff.y <= TOP, {
    jeff: { jump: true },
    ...held,
  })
}

describe("a vine", () => {
  it("takes Jeff up a cliff, from where he pulls Jacob up", () => {
    const game = play(cliff(9))
    climbUp(game)
    game.until(isUp, { jeff: { right: true } })
    game.step({ jeff: { grab: true } })
    game.until(
      ({ players }) => players.jacob.isGrounded && players.jacob.y === TOP,
    )
  })

  it("doesn't hold Jacob, in his armour", () => {
    const game = play(cliff(9))
    for (let i = 0; i < 300; i += 1) {
      game.step({ jacob: { right: true, jump: i % 50 > 5 } })
      expect(game.world.players.jacob.y).toBeGreaterThan(TOP)
    }
  })

  it("lets Jeff rest on it", () => {
    const game = play(cliff(9))
    game.until(({ players }) => players.jeff.x > 7.3 * TILE, {
      jeff: { right: true },
    })
    game.until(({ players }) => players.jeff.y < 6 * TILE, {
      jeff: { jump: true },
    })
    const { y } = game.world.players.jeff
    game.hold(60)
    expect(game.world.players.jeff.y).toBe(y)
  })

  it("is out of reach when it ends high up, but not from Jacob's shield", () => {
    const end = 6
    const alone = play(cliff(end))
    for (let i = 0; i < 300; i += 1) {
      alone.step({ jeff: { right: true, jump: i % 50 > 5 } })
      expect(alone.world.players.jeff.y).toBeGreaterThan(end * TILE)
    }
    const game = play(cliff(end, ".A....G"))
    const jacob = { x: true }
    const top = game.world.players.jacob.y
    game.until(({ players }) => players.jeff.x > 4.8 * TILE, {
      jeff: { right: true },
      jacob,
    })
    game.until(
      ({ players }) => players.jeff.isGrounded && players.jeff.y < top,
      { jeff: { right: true, jump: true }, jacob },
    )
    game.step({ jacob })
    climbUp(game, { jacob })
    game.until(isUp, { jeff: { right: true }, jacob })
  })

  it("lets Jeff hop on to the next one", () => {
    const game = play([
      "...v..v.......",
      "...v..v.......",
      "...v..v.......",
      "GA............",
      "##.......#####",
      "##.......#####",
    ])
    const hang = (column: number) => (world: World) =>
      world.players.jeff.isClimbing &&
      Math.floor(world.players.jeff.x / TILE) === column
    game.until(hang(3), { jeff: { right: true, jump: true } })
    game.step({ jeff: { jump: true } })
    game.until(hang(6), { jeff: { right: true, jump: true } })
    game.step({ jeff: { jump: true } })
    game.until(
      ({ players }) => players.jeff.isGrounded && players.jeff.x > 9 * TILE,
      { jeff: { right: true, jump: true } },
    )
    expect(game.world.players.jeff.y).toBe(4 * TILE)
  })
  it("lets go of Jeff even right below a ceiling", () => {
    const game = play([
      "##############",
      "...v..........",
      "...v..........",
      "GA............",
      "##############",
    ])
    game.until(({ players }) => players.jeff.isClimbing, {
      jeff: { right: true, jump: true },
    })
    game.hold(60, { jeff: { jump: true } })
    game.until(({ players }) => players.jeff.x > 6 * TILE, {
      jeff: { right: true, jump: true },
    })
  })
})
