import { describe, expect, it } from "vitest"
import { TILE } from "@/src/sim/units"
import type { World } from "@/src/sim/world"
import { play } from "./play"

/** Feet of a player who stands on a row, and the far side of a column. */
const isUp =
  (who: "jeff" | "jacob", row: number, column: number) =>
  ({ players }: World) =>
    players[who].isGrounded &&
    players[who].y === row * TILE &&
    players[who].x > column * TILE

/** A wall that is as high as it is told. */
const wall = (height: number, start = "..G.A.") => [
  ...Array.from({ length: 5 }, () => "................"),
  ...Array.from({ length: height - 1 }, () => "......##########"),
  `${start}##########`,
  "################",
]

describe("Jeff's ladder", () => {
  it("takes Jacob up a wall of five tiles, and he pulls Jeff up", () => {
    const game = play(wall(5))
    game.until(({ players }) => players.jeff.x > 5.5 * TILE, {
      jeff: { right: true },
    })
    game.until(isUp("jacob", 5, 6), {
      jeff: { x: true },
      jacob: { right: true, jump: true },
    })
    game.step({ jacob: { grab: true } })
    game.until(isUp("jeff", 5, 6))
    expect(game.world.outcome).toBeNull()
  })

  it("lets Jacob rest halfway, with his shield up", () => {
    const game = play(wall(5, "...GA."))
    const isHalfway = ({ players }: World) => players.jacob.y < 8 * TILE
    game.until(isHalfway, {
      jeff: { x: true },
      jacob: { right: true, jump: true },
    })
    const { y } = game.world.players.jacob
    game.hold(30, { jeff: { x: true }, jacob: { x: true } })
    expect(game.world.players.jacob).toMatchObject({ y, form: "shield" })
    game.step({ jacob: { x: true } })
    game.hold(5, { jacob: { x: true } })
    expect(game.world.players.jacob.y).toBeGreaterThan(y)
  })
})

describe("Jeff's spring", () => {
  it("throws Jacob up a wall that a ladder is too short for", () => {
    const game = play(wall(6))
    game.until(isUp("jacob", 5, 6), {
      jeff: { b: true },
      jacob: { right: true },
    })
    expect(game.world.players.jeff.form).toBe("spring")
  })

  it("isn't there to run through when Jeff is himself", () => {
    const game = play(["......", "G..A..", "######"])
    game.hold(60, { jacob: { right: true } })
    expect(game.world.players.jacob.y).toBe(2 * TILE)
  })
})

/** A chasm that is wider than either gets across, or than the other can reach. */
const chasm = (width: number) => {
  const open = ".".repeat(width)
  return [
    ...Array.from({ length: 8 }, () => `......${open}........`),
    `..G.A.${open}........`,
    `######${open}########`,
  ]
}
const FLOOR = 9

describe("Jacob's glider", () => {
  it("falls slowly", () => {
    const fall = (y: boolean) => {
      const game = play([...chasm(9).slice(0, 9), "#".repeat(23)])
      game.hold(20, { jacob: { jump: true } })
      let steps = 0
      while (!game.world.players.jacob.isGrounded) {
        game.step({ jacob: { y } })
        steps += 1
      }
      return steps
    }
    expect(fall(true)).toBeGreaterThan(fall(false))
  })

  it("isn't enough for a wide pit without a spring", () => {
    for (let wait = 0; wait < 60; wait += 1) {
      const game = play(chasm(5))
      game.hold(wait, { jacob: { right: true } })
      if (game.world.outcome) break
      game.hold(120, { jacob: { right: true, jump: true, y: true } })
      expect(game.world.players.jacob.x).toBeLessThan(11 * TILE)
    }
  })

  /** Jacob comes by the spring, and is up in the air. */
  const flying = () => {
    const game = play(chasm(9))
    game.until(({ players }) => players.jeff.x > 5.5 * TILE, {
      jeff: { right: true },
    })
    game.until(({ players }) => players.jacob.speedY < -10, {
      jeff: { b: true },
      jacob: { right: true },
    })
    game.hold(5, { jacob: { right: true, y: true } })
    return game
  }

  it("carries Jeff across, who threw Jacob up", () => {
    const game = flying()
    game.step({ jeff: { grab: true }, jacob: { right: true, y: true } })
    game.until(({ players }) => players.jeff.isHanging, {
      jacob: { right: true, y: true },
    })
    game.until(isUp("jacob", FLOOR, 15), { jacob: { right: true, y: true } })
    game.hold(2)
    expect(isUp("jeff", FLOOR, 15)(game.world)).toBe(true)
    expect(game.world.outcome).toBeNull()
  })

  it("can pick Jeff up as well", () => {
    const game = flying()
    game.step({ jacob: { right: true, y: true, grab: true } })
    game.until(({ players }) => players.jeff.isHanging, {
      jacob: { right: true, y: true },
    })
  })

  it("lets Jeff jump off", () => {
    const game = flying()
    game.step({ jeff: { grab: true }, jacob: { y: true } })
    game.until(({ players }) => players.jeff.isHanging, {
      jacob: { y: true },
    })
    game.hold(3, { jeff: { jump: true }, jacob: { y: true } })
    const { jeff } = game.world.players
    expect(jeff.isHanging).toBe(false)
    expect(jeff.speedY).toBeLessThan(0)
  })
})

describe("Jacob's ball", () => {
  const barrier = (runUp: number) => {
    const open = ".".repeat(runUp)
    return [
      `....${open}w.....`,
      `....${open}w.....`,
      `.AG.${open}w.....`,
      "#".repeat(10 + runUp),
    ]
  }

  it("smashes a barrier after a run-up", () => {
    const game = play(barrier(10))
    game.until(({ players }) => players.jacob.x > 16 * TILE, {
      jacob: { right: true, b: true },
    })
    expect(game.world.blocks.smashed).toEqual([14])
  })

  it.each([
    ["without a run-up", 1, true],
    ["on foot", 10, false],
  ])("is stopped by it %s", (_, runUp, b) => {
    const game = play(barrier(runUp))
    game.hold(200, { jacob: { right: true, b } })
    expect(game.world.blocks.smashed).toEqual([])
    expect(game.world.players.jacob.x).toBeLessThan((4 + runUp) * TILE)
  })

  it("gives Jeff a ride", () => {
    const game = play([
      "....................",
      "....................",
      ".AG.................",
      "####################",
    ])
    game.hold(2, { jacob: { b: true } })
    const isOnTop = () => game.world.players.jeff.y < 2.5 * TILE
    while (!isOnTop() || !game.world.players.jeff.isGrounded) {
      const { jeff, jacob } = game.world.players
      expect(game.world.step).toBeLessThan(200)
      game.step({
        jeff: { right: jeff.x < jacob.x, jump: true },
        jacob: { b: true },
      })
    }
    game.hold(60, { jacob: { b: true, right: true } })
    const { jeff, jacob } = game.world.players
    expect(jeff.y).toBeLessThan(jacob.y - TILE)
    expect(Math.abs(jeff.x - jacob.x)).toBeLessThan(TILE)
    expect(jacob.x).toBeGreaterThan(4 * TILE)
  })
})

describe("spikes", () => {
  const SPIKES = [
    "................",
    ".G.A............",
    "#####.....######",
    "#####^^^^^######",
    "################",
  ]
  it("end the game", () => {
    const game = play(SPIKES)
    game.until(({ outcome }) => outcome !== null, { jacob: { right: true } })
    expect(game.world.outcome).toMatchObject({ who: "jacob", how: "spikes" })
  })

  it("do nothing under a bridge", () => {
    const game = play(SPIKES)
    game.until(({ players }) => players.jeff.x > 4.5 * TILE, {
      jeff: { right: true },
    })
    game.until(({ players }) => players.jacob.x > 11 * TILE, {
      jeff: { y: true },
      jacob: { right: true },
    })
  })
})
