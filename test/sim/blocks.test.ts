import { describe, expect, it } from "vitest"
import { SHIELD_HEIGHT } from "@/src/sim/shield"
import { TILE } from "@/src/sim/units"
import { play } from "./play"

describe("standing on Jacob's shield", () => {
  /** A wall that is too high to jump. */
  const WALL = [
    "............",
    "............",
    "............",
    "............",
    ".......#####",
    ".......#####",
    ".A..G..#####",
    "############",
  ]
  const TOP = 4 * TILE

  it("lifts Jeff by its height", () => {
    const game = play(WALL)
    const shield = { transform: true }
    const above = game.world.players.jacob.x
    game.until(({ players }) => players.jeff.x > above - TILE, {
      jeff: { right: true },
      jacob: shield,
    })
    game.until(({ players }) => players.jeff.x >= above - TILE / 4, {
      jeff: { right: true, jump: true },
      jacob: shield,
    })
    game.until(({ players }) => players.jeff.isGrounded, {
      jeff: { jump: true },
      jacob: shield,
    })
    expect(game.world.players.jeff.y).toBe(7 * TILE - SHIELD_HEIGHT)
  })

  it.each(["jeff", "jacob"] as const)(
    "is needed: %s can't get up alone",
    (who) => {
      const game = play(WALL)
      for (let i = 0; i < 400; i += 1) {
        game.step({ [who]: { right: true, jump: i % 50 > 5 } })
        expect(game.world.players[who].y).toBeGreaterThan(TOP)
      }
    },
  )

  it("gets both up a wall, as Jeff pulls Jacob after him", () => {
    const game = play(WALL)
    const shield = { transform: true }
    game.until(({ players }) => players.jacob.x > 6.5 * TILE, {
      jacob: { right: true },
    })
    game.until(({ players }) => players.jeff.x > 5.2 * TILE, {
      jeff: { right: true },
      jacob: shield,
    })
    game.until(
      ({ players }) => players.jeff.isGrounded && players.jeff.y < 7 * TILE - 1,
      {
        jeff: { right: true, jump: true },
        jacob: shield,
      },
    )
    game.step({ jacob: shield })
    game.until(
      ({ players }) => players.jeff.isGrounded && players.jeff.y === TOP,
      {
        jeff: { right: true, jump: true },
        jacob: shield,
      },
    )
    game.step()
    game.step({ jeff: { grab: true } })
    game.until(
      ({ players }) => players.jacob.isGrounded && players.jacob.y === TOP,
    )
    expect(game.world.outcome).toBeNull()
  })

  it("carries Jeff along as Jacob walks", () => {
    const game = play([
      "............",
      "............",
      "............",
      "A.G.........",
      "############",
    ])
    const shield = { transform: true }
    game.until(
      ({ players }) => players.jeff.y < 4 * TILE - 1 && players.jeff.isGrounded,
      {
        jeff: { right: true, jump: true },
        jacob: shield,
      },
    )
    const before = game.world.players
    game.hold(60, { jacob: { ...shield, right: true } })
    const after = game.world.players
    expect(after.jacob.x).toBeGreaterThan(before.jacob.x + TILE)
    expect(after.jeff.y).toBe(before.jeff.y)
    expect(after.jeff.x).toBeGreaterThan(before.jeff.x + TILE)
  })
})

describe("a crumbling floor", () => {
  const FLOOR = [
    "....................",
    "A..G................",
    "##xxxx##############",
  ]

  it("holds whoever keeps running", () => {
    const game = play(FLOOR)
    game.until(({ players }) => players.jeff.x > 7 * TILE, {
      jeff: { right: true },
      jacob: { right: true },
    })
    expect(game.world.outcome).toBeNull()
  })

  it("drops whoever stays, bridge or not", () => {
    const standing = play(FLOOR)
    standing.until(({ outcome }) => outcome !== null)
    expect(standing.world.outcome).toMatchObject({ who: "jacob", how: "fall" })

    const bridge = play(["..........", "G..A......", "##xxxx####"])
    bridge.until(({ outcome }) => outcome !== null, {
      jeff: { transform: true },
    })
    expect(bridge.world.outcome).toMatchObject({ who: "jeff", how: "fall" })
  })
})

describe("a switch", () => {
  const GATE = ["#######a####", "#######a####", ".A.1.G.a....", "############"]
  const push = { jacob: { right: true } }

  it("has a gate that is shut until someone stands on it", () => {
    const game = play(GATE)
    game.hold(120, push)
    expect(game.world.players.jacob.x).toBeLessThan(7 * TILE)
    game.until(({ players }) => players.jeff.x > 3.4 * TILE, {
      jeff: { right: true },
    })
    game.until(({ players }) => players.jacob.x > 8.5 * TILE, push)
  })

  it("shuts again when they leave, but never on a player", () => {
    const game = play(GATE)
    game.until(({ players }) => players.jeff.x > 3.4 * TILE, {
      jeff: { right: true },
    })
    game.until(({ players }) => players.jacob.x > 7.4 * TILE, push)
    game.until(({ players }) => players.jeff.x < 2 * TILE, {
      jeff: { left: true },
    })
    const inside = game.world.players.jacob.x
    game.until(({ players }) => players.jacob.x > inside + TILE, push)
    game.hold(60, { jacob: { left: true } })
    expect(game.world.players.jacob.x).toBeGreaterThan(8 * TILE)
  })

  it("stops shots with its gate", () => {
    const game = play([
      "#####a######",
      "#####a######",
      "1A.G.a...C..",
      "############",
    ])
    game.hold(400)
    expect(game.world.outcome).toBeNull()
  })
})

describe("a checkpoint", () => {
  const LEVEL = ["................", ".A.G....K.......", "################"]
  const right = { right: true }

  it("counts once both have reached it", () => {
    const game = play(LEVEL)
    game.until(({ players }) => players.jacob.x > 9 * TILE, { jacob: right })
    expect(game.world.checkpoint).toBeNull()
    game.until(({ players }) => players.jeff.x > 9 * TILE, { jeff: right })
    expect(game.world.checkpoint).toBe(0)
  })

  it("is where both can start again, a little way into the view", () => {
    const game = play(LEVEL, 1, 0)
    const { players, camera, checkpoint } = game.world
    expect(checkpoint).toBe(0)
    expect(players.jeff.x).toBeGreaterThan(camera + 2 * TILE)
    expect(Math.abs(players.jeff.x - 8.5 * TILE)).toBeLessThan(TILE)
    game.hold(30)
    expect(game.world.outcome).toBeNull()
  })
})
