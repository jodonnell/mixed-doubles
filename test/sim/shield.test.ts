import { describe, expect, it } from "vitest"
import { TILE } from "@/src/sim/units"
import type { World } from "@/src/sim/world"
import { play } from "./play"

/** Too low to jump over a shot. */
const TUNNEL = [
  "####################",
  "....................",
  ".A.G...........C....",
  "####################",
]
const CANNON = 15.5 * TILE
const hasShots = ({ shots }: World) => shots.length > 0

describe("a cannon", () => {
  it("fires again and again", () => {
    const game = play(TUNNEL)
    game.until(hasShots, { jacob: { x: true } })
    const [first] = game.world.shots
    game.until(({ shots }) => shots.length > 1, { jacob: { x: true } })
    expect(game.world.shots[0].x).toBeLessThan(first.x)
  })

  it("ends the game with a hit", () => {
    const game = play(TUNNEL)
    game.until(({ outcome }) => outcome !== null)
    expect(game.world.outcome).toEqual({
      isWon: false,
      who: "jacob",
      how: "shot",
    })
  })

  it("doesn't hit whoever has got past its muzzle", () => {
    const game = play(["............", "...CAG......", "############"])
    game.hold(200)
    game.until(({ players }) => players.jeff.x < 4.1 * TILE, {
      jeff: { left: true },
    })
    game.hold(200)
    expect(game.world.shots).not.toEqual([])
    expect(game.world.outcome).toBeNull()
  })

  it.each(["jeff", "jacob"] as const)("can't be passed by %s alone", (who) => {
    // Whatever the moment of the jump, with the other player out of the way
    for (let every = 10; every < 60; every += 1) {
      const game = play([
        "####################",
        "....................",
        who === "jeff" ? "...A...........C...." : "...G...........C....",
        "####################",
        who === "jeff" ? "G..................." : "A...................",
        "####################",
      ])
      for (let i = 0; i < 400; i += 1) {
        game.step({ [who]: { right: true, jump: i % every === 0 } })
      }
      expect(game.world.outcome).toMatchObject({ who, how: "shot" })
    }
  })

  it("stays silent until it is in view", () => {
    const game = play([
      ".".repeat(40),
      `A.G${".".repeat(30)}C......`,
      "#".repeat(40),
    ])
    game.hold(300)
    expect(game.world.shots).toEqual([])
  })

  it("can't shoot through walls", () => {
    const game = play([
      "####################",
      "........#...........",
      ".A.G....#......C....",
      "####################",
    ])
    game.hold(500)
    expect(game.world.outcome).toBeNull()
  })
})

describe("Jacob's shield", () => {
  it("stops shots for both of them", () => {
    const game = play(TUNNEL)
    game.hold(500, { jacob: { x: true } })
    expect(game.world.outcome).toBeNull()
  })

  it("lets him walk up to the cannon, but slower than he runs", () => {
    const game = play(TUNNEL)
    const running = play(["......", "A.G...", "######"])
    const start = game.world.players.jacob.x
    const runningStart = running.world.players.jacob.x
    game.hold(10, { jacob: { x: true, right: true } })
    running.hold(10, { jacob: { right: true } })
    const walked = game.world.players.jacob.x - start
    expect(walked).toBeGreaterThan(0)
    expect(walked).toBeLessThan(running.world.players.jacob.x - runningStart)

    game.until(({ players }) => players.jacob.x > CANNON, {
      jacob: { x: true, right: true },
    })
    expect(game.world.outcome).toBeNull()
  })

  it("is no use against shots from behind", () => {
    const game = play([
      "####################",
      "....................",
      ".A.....G.......C....",
      "####################",
    ])
    game.step({ jacob: { left: true } })
    game.until(({ outcome }) => outcome !== null, {
      jacob: { x: true },
    })
    expect(game.world.outcome).toMatchObject({ who: "jacob", how: "shot" })
  })

  it("is too heavy to jump with", () => {
    const game = play(TUNNEL)
    game.step({ jacob: { x: true } })
    game.step({ jacob: { x: true, jump: true } })
    expect(game.world.players.jacob.isGrounded).toBe(true)
  })
})

describe("a shot", () => {
  it("passes over a bridge", () => {
    const game = play([
      "####################",
      "....................",
      "G......A.......C....",
      "####################",
    ])
    game.until(
      ({ shots, players }) => shots.some(({ x }) => x < players.jeff.x - TILE),
      { jeff: { y: true } },
    )
    expect(game.world.outcome).toBeNull()
  })

  it("misses a player who is being pulled", () => {
    const game = play([
      "####################",
      "....................",
      ".A.....G.......C....",
      "####################",
    ])
    const guard = { x: true }
    game.until(hasShots, { jacob: guard })
    // The shot is between them, as Jacob lets it by.
    game.until(
      ({ shots, players }) => shots[0].x < players.jacob.x + 2 * TILE,
      {
        jacob: guard,
      },
    )
    game.step({ jeff: { grab: true } })
    game.until(({ players }) => !players.jacob.isPulled)
    expect(game.world.outcome).toBeNull()
  })
})
