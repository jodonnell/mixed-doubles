import { describe, expect, it } from "vitest"
import { ATTACK_STEPS, FIST_DROPS_AT } from "@/src/sim/colossus"
import { parseLevel } from "@/src/sim/level"
import { PIXEL, TILE } from "@/src/sim/units"
import { createWorld, type World } from "@/src/sim/world"
import { play } from "./play"

/** A ruin with him in it. What comes after `E` is where he can't follow. */
const ruin = (floor: string, width = 40) => [
  ...Array.from({ length: 7 }, () => ".".repeat(width)),
  floor.padEnd(width - 2, ".") + "E.",
  "#".repeat(width),
]
const strikes = ({ colossus }: World) =>
  colossus?.attack?.kind === "fist" && colossus.attack.since >= FIST_DROPS_AT
const aims = ({ colossus }: World) => colossus?.attack !== null
const isDone = ({ colossus }: World) => colossus?.attack === null

describe("the Colossus", () => {
  it("is only where a level has him", () => {
    expect(play(["....", "A..G", "####"]).world.colossus).toBeNull()
    expect(play(ruin("A.G")).world.colossus).not.toBeNull()
  })

  describe("strikes with his fist", () => {
    it("after he has aimed for long enough to get away", () => {
      const game = play(ruin("......A.!.G"))
      game.until(({ players }) => players.jeff.x > 8.4 * TILE, {
        jeff: { right: true },
      })
      game.until(aims)
      expect(game.world.colossus?.attack?.at.x).toBe(8.5 * TILE)
      let warned = 0
      while (!strikes(game.world)) {
        game.step()
        warned += 1
      }
      expect(game.world.outcome).toBeNull()

      const again = play(ruin("......A.!.G"))
      again.until(({ players }) => players.jeff.x > 8.4 * TILE, {
        jeff: { right: true },
      })
      again.until(aims)
      again.hold(warned / 2)
      again.hold(warned / 2, { jeff: { left: true } })
      again.until(isDone)
      expect(again.world.outcome).toBeNull()
    })

    it("and ends the game for whoever stays there", () => {
      const game = play(ruin(".....!AG"))
      game.until(({ outcome }) => outcome !== null)
      expect(game.world.outcome).toEqual({
        isWon: false,
        who: "jeff",
        how: "fist",
      })
    })

    it("but not through the shield, or on a bridge", () => {
      const shielded = play(ruin("......!AG"))
      shielded.until(aims, { jacob: { x: true } })
      shielded.until(isDone, { jacob: { x: true } })
      expect(shielded.world.outcome).toBeNull()
      const bridge = play(ruin("G.....!A"))
      bridge.until(aims, { jeff: { y: true } })
      bridge.until(isDone, { jeff: { y: true } })
      expect(bridge.world.outcome).toBeNull()
    })
  })

  describe("throws a rock from behind", () => {
    const THROW = ruin("........A.G...>")
    it("that ends the game for whoever is in its way", () => {
      const game = play(THROW)
      game.until(({ outcome }) => outcome !== null, { jacob: { x: true } })
      expect(game.world.outcome).toMatchObject({ who: "jeff", how: "boulder" })
      expect(game.world.step).toBeGreaterThan(ATTACK_STEPS / 2)
    })

    it("and the shield stops it if Jacob looks back", () => {
      const game = play(ruin("........G.A...>"))
      game.step({ jacob: { left: true } })
      game.until(({ shots }) => shots.length > 0, { jacob: { x: true } })
      game.until(({ shots }) => shots.length === 0, { jacob: { x: true } })
      expect(game.world.outcome).toBeNull()
    })
  })

  it("leaves alone whoever is well past the place", () => {
    const game = play(ruin("....!....AG"))
    for (let i = 0; i < 2 * ATTACK_STEPS; i += 1) {
      game.step()
      expect(game.world.colossus?.attack).toBeNull()
    }
  })

  describe("is hurt by the ruins", () => {
    /** The barrier holds up what comes down on him. */
    const PILLAR = ruin("........AG..........w.........!", 60).map((row, i) =>
      i === 0 ? `${".".repeat(20)}#${row.slice(21)}` : row,
    )
    const roll = { jacob: { right: true, b: true } }
    const isHit = ({ colossus }: World) => colossus?.hits.length === 1

    it("which stops him for a while, and slows down the view", () => {
      const level = parseLevel(PILLAR, PIXEL / 4)
      const speed = (game: ReturnType<typeof play>) => {
        const { camera } = game.world
        game.step()
        return game.world.camera - camera
      }
      const game = play(level)
      const usual = speed(game)
      game.until(isHit, roll)
      expect(speed(game)).toBeLessThan(usual)
      expect(speed(game)).toBeGreaterThan(0)
      while ((game.world.colossus?.dazed ?? 0) > 0) {
        expect(game.world.colossus?.attack).toBeNull()
        game.step()
      }
      expect(speed(game)).toBe(usual)
    })

    it("by a switch as well, but only once", () => {
      const game = play(ruin("A...1....G"))
      const isOn = ({ blocks }: World) => blocks.openGates === "a"
      for (let i = 0; i < 2; i += 1) {
        game.until(isOn, { jeff: { right: true } })
        expect(game.world.colossus?.hits).toHaveLength(1)
        game.until((world) => !isOn(world), { jeff: { left: true } })
      }
    })

    it("and still is, after a start from a checkpoint", () => {
      const level = parseLevel(
        PILLAR.map((row, i) =>
          i === 7 ? `${row.slice(0, 26)}K${row.slice(27)}` : row,
        ),
        0,
      )
      expect(createWorld(level).colossus?.hits).toHaveLength(0)
      expect(createWorld(level, 0).colossus?.hits).toHaveLength(1)
    })
  })

  it("falls where he can't follow, and attacks no more", () => {
    const game = play([
      "............................................................",
      "G.A..............E..........................!...............",
      "############################################################",
    ])
    const run = { jeff: { right: true }, jacob: { right: true } }
    expect(game.world.colossus?.fallenAt).toBeNull()
    game.until(({ colossus }) => colossus?.fallenAt !== null, run)
    game.until(({ players }) => players.jeff.x > 44 * TILE, run)
    for (let i = 0; i < 2 * ATTACK_STEPS; i += 1) {
      game.step()
      expect(game.world.colossus?.attack).toBeNull()
    }
  })
})
