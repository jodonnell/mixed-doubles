import { describe, expect, it } from "vitest"
import { createGame } from "@/src/session/game"
import type { GameEvent } from "@/src/session/events"
import { NO_BUTTONS, type Buttons } from "@/src/sim/buttons"
import { ATTACK_STEPS } from "@/src/sim/colossus"
import { parseLevel } from "@/src/sim/level"
import { ROCK_STEPS } from "@/src/sim/rocks"

/** Runs a game, and gives what happened in it. */
const run = (rows: readonly string[]) => {
  const events: GameEvent[] = []
  let jeff: Partial<Buttons> = {}
  let jacob: Partial<Buttons> = {}
  const game = createGame(
    [parseLevel(rows, 0)],
    () => ({
      jeff: { ...NO_BUTTONS, ...jeff },
      jacob: { ...NO_BUTTONS, ...jacob },
    }),
    (event) => events.push(event),
  )
  return {
    hold(
      steps: number,
      held: { jeff?: Partial<Buttons>; jacob?: Partial<Buttons> } = {},
    ) {
      jeff = held.jeff ?? {}
      jacob = held.jacob ?? {}
      for (let i = 0; i < steps; i += 1) game.step()
    },
    events,
    kinds: () => events.map(({ kind }) => kind),
  }
}
const OPEN = ["............", "............", ".A...G......", "############"]

describe("what happens in a game", () => {
  it("is nothing while both stand still", () => {
    const game = run(OPEN)
    game.hold(20)
    expect(game.events).toEqual([])
  })

  it("tells of a jump and the landing, once each", () => {
    const game = run(OPEN)
    game.hold(100, { jeff: { jump: true } })
    expect(game.events).toEqual([
      { kind: "jump", who: "jeff" },
      { kind: "land", who: "jeff" },
    ])
  })

  it("tells when a player changes form and back", () => {
    const game = run(OPEN)
    game.hold(10, { jeff: { y: true } })
    game.hold(10)
    expect(game.events).toEqual([
      { kind: "transform", who: "jeff" },
      { kind: "revert", who: "jeff" },
    ])
  })

  it("tells of a pull, from the grab to the arrival", () => {
    const game = run(OPEN)
    game.hold(60, { jacob: { grab: true } })
    expect(game.events).toContainEqual({ kind: "pull", who: "jeff" })
    expect(game.events).toContainEqual({ kind: "arrive", who: "jeff" })
    expect(game.kinds()).not.toContain("jump")
  })

  it("tells of a clutch save, but not of any other pull", () => {
    const pit = [
      "............",
      "..G.A.......",
      "#####.......",
      "#####.......",
      "#####.......",
      "#####.......",
      "#####.......",
    ]
    const game = run(pit)
    game.hold(4, { jacob: { grab: true } })
    expect(game.kinds()).not.toContain("clutch")
    const falling = run(pit)
    falling.hold(30, { jeff: { right: true } })
    falling.hold(1, { jacob: { grab: true } })
    expect(falling.events).toContainEqual({ kind: "clutch", who: "jacob" })
  })

  it("tells of gates, crumbling floors and checkpoints", () => {
    const game = run([
      "....................",
      "A.G.K1..............",
      "######xxx###########",
    ])
    game.hold(150, { jeff: { right: true }, jacob: { right: true } })
    expect(game.kinds().filter((kind) => kind === "crumble")).toHaveLength(3)
    expect(game.kinds().filter((kind) => kind === "checkpoint")).toHaveLength(1)
    expect(game.events).toContainEqual({ kind: "open", gate: "a" })
    expect(game.events).toContainEqual({ kind: "shut", gate: "a" })
  })

  it("tells of shots that are fired and stopped", () => {
    const game = run([
      "############",
      "............",
      "A.G......C..",
      "############",
    ])
    game.hold(200, { jacob: { x: true } })
    expect(game.kinds()).toContain("fire")
    expect(game.kinds()).toContain("block")
  })

  it("tells of rocks as they shake, and as they break", () => {
    const cave = (floor: string) => [
      "############",
      "....r.......",
      "............",
      "............",
      "............",
      floor,
      "############",
    ]
    const dodged = run(cave("A.......G..."))
    dodged.hold(ROCK_STEPS, { jeff: { x: true } })
    const kinds = dodged.kinds()
    expect(kinds.filter((kind) => kind === "rumble")).toHaveLength(1)
    dodged.hold(ROCK_STEPS, { jeff: { x: true } })
    expect(dodged.kinds()).toContain("shatter")
    expect(dodged.kinds()).not.toContain("block")

    const covered = run(cave("A...G......."))
    covered.hold(2 * ROCK_STEPS, { jacob: { x: true } })
    expect(covered.kinds()).toContain("block")
  })

  describe("with the Colossus behind them", () => {
    const ruin = (floor: string) => [
      ...Array.from({ length: 7 }, () => ".".repeat(22)),
      floor.padEnd(20, ".") + "E.",
      "#".repeat(22),
    ]
    /** Long enough for one attack, and not for a second one. */
    const ONCE = 1.5 * ATTACK_STEPS
    /** The game waits for the first button. */
    const FIRST_STEP = { jacob: { right: true } }

    it("tells when he aims and when he strikes", () => {
      const game = run(ruin("....A.G...!"))
      game.hold(1, FIRST_STEP)
      game.hold(ONCE)
      expect(game.kinds()).toEqual(["aim", "slam"])
    })

    it("tells when the shield stops his fist", () => {
      const game = run(ruin("......!AG"))
      game.hold(ONCE, { jacob: { x: true } })
      expect(game.kinds()).toEqual(["transform", "aim", "block"])
    })

    it("tells when he throws, and when that breaks on a wall", () => {
      const game = run(ruin("....#...A.G..>"))
      game.hold(1, FIRST_STEP)
      game.hold(ONCE)
      expect(game.kinds()).toEqual(["aim", "throw", "shatter"])
    })

    it("tells when the ruins come down on him", () => {
      const game = run(ruin("..........A.G1...a"))
      game.hold(ONCE, { jacob: { right: true } })
      expect(game.kinds()).toContain("ruin")
    })
  })

  it("tells once who lost it, and how", () => {
    const game = run(["......", "A.G...", "###..."])
    game.hold(100, { jacob: { right: true } })
    expect(game.events.filter(({ kind }) => kind === "lose")).toEqual([
      { kind: "lose", who: "jacob", how: "fall" },
    ])
  })

  it("tells of a win", () => {
    const game = run(["......", "A.GF..", "######"])
    game.hold(60, { jeff: { right: true }, jacob: { right: true } })
    expect(game.kinds()).toContain("win")
  })
})
