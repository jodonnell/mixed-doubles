import { describe, expect, it } from "vitest"
import { BODY_WIDTH } from "@/src/sim/player"
import { PIXEL, TILE } from "@/src/sim/units"
import { VIEW_WIDTH } from "@/src/sim/world"
import { parseLevel } from "@/src/sim/level"
import { play } from "./play"

const WIDE = "............................"
const FLOOR = "############################"
const OPEN = [WIDE, "...A..G.....................", FLOOR]

describe("scrolling", () => {
  it("moves the view on by itself", () => {
    const game = play(OPEN, PIXEL)
    game.hold(10)
    expect(game.world.camera).toBe(10 * PIXEL)
  })

  it("goes faster or slower from place to place", () => {
    const slow = { from: 0, speed: PIXEL }
    const fast = { from: 12, speed: 3 * PIXEL }
    const game = play(parseLevel(OPEN, [slow, fast]))
    const moved = () => {
      const before = game.world.camera
      game.step()
      return game.world.camera - before
    }
    expect(moved()).toBe(slow.speed)
    game.until(({ camera }) => camera > 12 * TILE, {
      jeff: { right: true },
      jacob: { right: true },
    })
    // Until the view has caught up with them
    game.hold(30)
    expect(moved()).toBe(fast.speed)
  })

  it("hurries to keep up when both players are far ahead", () => {
    const game = play(OPEN)
    game.hold(200, { jeff: { right: true }, jacob: { right: true } })
    const { camera, players } = game.world
    expect(camera).toBeGreaterThan(0)
    expect(players.jacob.x + BODY_WIDTH / 2).toBeLessThan(camera + VIEW_WIDTH)
  })

  it("doesn't leave a player behind for one who runs ahead", () => {
    const game = play(OPEN)
    game.hold(200, { jacob: { right: true } })
    expect(game.world.camera).toBe(0)
  })

  it("holds players back at the right edge", () => {
    const game = play(OPEN)
    game.hold(400, { jacob: { right: true } })
    expect(game.world.players.jacob.x + BODY_WIDTH / 2).toBe(VIEW_WIDTH)
  })
})

describe("losing", () => {
  it("happens when either player touches the left edge", () => {
    const game = play(OPEN, PIXEL)
    game.until(({ outcome }) => outcome !== null, { jacob: { right: true } })
    expect(game.world.outcome).toEqual({
      isWon: false,
      who: "jeff",
      how: "edge",
    })
    expect(game.world.players.jeff.x - BODY_WIDTH / 2).toBeLessThanOrEqual(
      game.world.camera,
    )
  })

  it("happens when a player falls out of the level", () => {
    const game = play([
      WIDE,
      "...A..G.....................",
      "#######.....................",
    ])
    game.until(({ outcome }) => outcome !== null, { jacob: { right: true } })
    expect(game.world.outcome).toEqual({
      isWon: false,
      who: "jacob",
      how: "fall",
    })
  })
})

describe("winning", () => {
  const FINISH = [WIDE, "...A..G...F.................", FLOOR]

  it("takes both players past the finish", () => {
    const game = play(FINISH)
    game.until(({ players }) => players.jacob.x > 12 * TILE, {
      jacob: { right: true },
    })
    expect(game.world.outcome).toBeNull()
    game.until(({ outcome }) => outcome !== null, { jeff: { right: true } })
    expect(game.world.outcome).toEqual({ isWon: true })
  })

  it("ends the game: nothing happens any more", () => {
    const game = play(FINISH, PIXEL / 2)
    const held = { jeff: { right: true }, jacob: { right: true } }
    game.until(({ outcome }) => outcome !== null, held)
    const end = game.world
    game.hold(10, held)
    expect(game.world).toEqual(end)
  })
})
