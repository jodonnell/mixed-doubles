import { describe, expect, it } from "vitest"
import { BODY_HEIGHT, BODY_WIDTH } from "@/src/sim/player"
import { TILE } from "@/src/sim/units"
import { play } from "./play"

const OPEN = [
  "............",
  "............",
  "............",
  "..A..G......",
  "############",
]
const FLOOR = 4 * TILE

describe("moving", () => {
  it("starts both players standing on the floor", () => {
    const game = play(OPEN)
    const before = game.world.players
    game.hold(10)
    expect(before.jeff.y).toBe(FLOOR)
    expect(game.world.players).toEqual(before)
    expect(before.jeff.x).toBeLessThan(before.jacob.x)
  })

  it("moves each player only by their own buttons", () => {
    const game = play(OPEN)
    const before = game.world.players
    game.hold(10, { jeff: { right: true }, jacob: { left: true } })
    expect(game.world.players.jeff.x).toBeGreaterThan(before.jeff.x)
    expect(game.world.players.jacob.x).toBeLessThan(before.jacob.x)
  })

  it("stands still if left and right are both held", () => {
    const game = play(OPEN)
    const before = game.world.players.jeff.x
    game.hold(10, { jeff: { left: true, right: true } })
    expect(game.world.players.jeff.x).toBe(before)
  })

  it("jumps over a tile, and lands again", () => {
    const game = play(OPEN)
    game.until(({ players }) => players.jeff.y < FLOOR - TILE, {
      jeff: { jump: true },
    })
    game.until(({ players }) => players.jeff.isGrounded)
    expect(game.world.players.jeff.y).toBe(FLOOR)
  })

  it("jumps higher the longer it is held", () => {
    const highest = (steps: number) => {
      const game = play(OPEN)
      let top = FLOOR
      for (let i = 0; i === 0 || !game.world.players.jeff.isGrounded; i += 1) {
        game.step({ jeff: { jump: i < steps } })
        top = Math.min(top, game.world.players.jeff.y)
      }
      return FLOOR - top
    }
    expect(highest(1)).toBeGreaterThan(0)
    expect(highest(1)).toBeLessThan(highest(8))
    expect(highest(8)).toBeLessThan(highest(30))
  })

  it("gets up to speed, and slides to a stop", () => {
    const game = play([
      ".".repeat(30),
      `..A..G${".".repeat(24)}`,
      "#".repeat(30),
    ])
    const moved = (held: { jeff?: { right: boolean } }) => {
      const before = game.world.players.jeff.x
      game.step(held)
      return game.world.players.jeff.x - before
    }
    const run = { jeff: { right: true } }
    const first = moved(run)
    game.hold(30, run)
    const full = moved(run)
    expect(first).toBeGreaterThan(0)
    expect(full).toBeGreaterThan(first)
    expect(moved(run)).toBe(full)
    const sliding = moved({})
    expect(sliding).toBeGreaterThan(0)
    expect(sliding).toBeLessThan(full)
    game.hold(30)
    expect(moved({})).toBe(0)
  })

  it("jumps once for each press", () => {
    const game = play(OPEN)
    const held = { jeff: { jump: true } }
    game.step(held)
    game.until(({ players }) => players.jeff.isGrounded, held)
    game.hold(10, held)
    expect(game.world.players.jeff.y).toBe(FLOOR)
  })

  it("jumps on landing if it was pressed just before", () => {
    const game = play(OPEN)
    game.step({ jeff: { jump: true } })
    game.until(
      ({ players }) =>
        players.jeff.speedY > 0 &&
        players.jeff.y + 2 * players.jeff.speedY > FLOOR,
    )
    game.step({ jeff: { jump: true } })
    game.hold(5)
    expect(game.world.players.jeff.speedY).toBeLessThan(0)
  })

  it("can still jump just after running off a ledge", () => {
    const game = play(["......", "......", "A.G...", "##....", "######"])
    game.until(({ players }) => !players.jeff.isGrounded, {
      jeff: { right: true },
    })
    game.step({ jeff: { right: true, jump: true } })
    expect(game.world.players.jeff.speedY).toBeLessThan(0)
  })

  it("is stopped by walls on both sides", () => {
    const game = play(["#......#", "#.A..G.#", "########"])
    game.hold(200, { jeff: { left: true }, jacob: { right: true } })
    expect(game.world.players.jeff.x - BODY_WIDTH / 2).toBe(TILE)
    expect(game.world.players.jacob.x + BODY_WIDTH / 2).toBe(7 * TILE)
  })

  it("is stopped by a ceiling", () => {
    const game = play(["######", "......", "A..G..", "######"])
    let highest = game.world.players.jeff.y
    const held = { jeff: { jump: true } }
    game.step(held)
    while (!game.world.players.jeff.isGrounded) {
      highest = Math.min(highest, game.world.players.jeff.y)
      game.step(held)
    }
    expect(highest - BODY_HEIGHT).toBe(TILE)
  })

  it("keeps every place a whole number", () => {
    const game = play(OPEN)
    for (let i = 0; i < 100; i += 1) {
      game.step({ jeff: { right: true, jump: i % 7 === 0 } })
      const { x, y, speedY } = game.world.players.jeff
      expect([x, y, speedY].every(Number.isInteger)).toBe(true)
    }
  })
})

describe("a level", () => {
  it("must have a start for each player", () => {
    expect(() => play(["A...", "####"])).toThrow("G")
  })

  it("must have rows of one length", () => {
    expect(() => play(["A.G.", "###"])).toThrow("long")
  })
})
