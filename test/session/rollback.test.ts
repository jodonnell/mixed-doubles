import { describe, expect, it } from "vitest"
import type { GameEvent } from "@/src/session/events"
import { createGame } from "@/src/session/game"
import type { Input } from "@/src/session/input"
import { createRollback, MAX_GUESSED } from "@/src/session/rollback"
import { startRun } from "@/src/session/run"
import { NO_BUTTONS, type Buttons } from "@/src/sim/buttons"
import type { Level } from "@/src/sim/level"
import { LEVELS } from "@/src/sim/levels"
import { COLOSSUS } from "@/src/sim/levels/colossus"
import { randomBelow, seedRandom } from "@/src/sim/random"
import type { Who, World } from "@/src/sim/world"
import { playAsPair } from "../sim/pair"
import { play } from "../sim/play"

const OTHER = { jeff: "jacob", jacob: "jeff" } as const
type Sent = { due: number; input: Input; lead: number }

/** Two computers. Whatever is sent takes from `least` to `most` rounds, and keeps its order. */
const connect = (
  read: (who: Who, step: number) => Buttons,
  {
    least = 0,
    most = 0,
    level = 0,
  }: { least?: number; most?: number; level?: number } = {},
) => {
  let random = seedRandom(7)
  let round = 0
  const wire: Record<Who, Sent[]> = { jeff: [], jacob: [] }
  const events: Record<Who, GameEvent[]> = { jeff: [], jacob: [] }
  const certain: Record<Who, World[]> = { jeff: [], jacob: [] }
  let restarts = 0
  const create = (who: Who) => {
    let step = 0
    return createRollback({
      levels: LEVELS,
      who,
      start: startRun(LEVELS, level),
      readButtons: () => read(who, step++),
      send(input, lead) {
        const drawn = randomBelow(random, most - least + 1)
        random = drawn.random
        const last = wire[OTHER[who]].at(-1)?.due ?? 0
        const due = Math.max(last, round + least + drawn.value)
        wire[OTHER[who]].push({ due, input, lead })
      },
      onEvent: (event) => events[who].push(event),
      onRestart: () => (restarts += 1),
      onCertain: ({ world }) => certain[who].push(world),
    })
  }
  const games = { jeff: create("jeff"), jacob: create("jacob") }
  return {
    games,
    events,
    certain,
    restarts: () => restarts,
    /** Each round both run a step, or only one while the other's page is hidden. */
    run(rounds: number, who: readonly Who[] = ["jeff", "jacob"]) {
      for (let i = 0; i < rounds; i += 1) {
        round += 1
        for (const each of who) {
          while (wire[each][0]?.due <= round) {
            const { input, lead } = wire[each].shift() as Sent
            games[each].receive(input, lead)
          }
          games[each].step()
        }
      }
    },
  }
}

const mash = (who: Who, step: number): Buttons => {
  const seed = Math.floor(step / 9) * 2 + (who === "jeff" ? 1 : 0)
  const bits = randomBelow(seedRandom(seed), 32).value
  return {
    left: (bits & 7) === 1,
    right: (bits & 3) !== 0,
    jump: (bits & 4) !== 0,
    x: (bits & 24) === 8,
    y: (bits & 27) === 24,
    b: (bits & 27) === 27,
    grab: (bits & 24) === 16,
  }
}

/** What two do who know a level: the buttons of each step. */
const solve = (level: Level) => {
  const game = play(level)
  const taped: { jeff: Buttons; jacob: Buttons }[] = []
  const step = game.step
  game.step = (held) => {
    taped.push({
      jeff: { ...NO_BUTTONS, ...held?.jeff },
      jacob: { ...NO_BUTTONS, ...held?.jacob },
    })
    step(held)
  }
  playAsPair(game)
  return taped
}

describe("a game over a network", () => {
  it.each([
    ["none", 0, 0],
    ["a little", 3, 3],
    ["an uneven", 2, 11],
    ["a very long", 25, 30],
  ])("is the same for both with %s delay", (_, least, most) => {
    const { certain, run } = connect(mash, { least, most })
    run(900)
    const both = Math.min(certain.jeff.length, certain.jacob.length)
    expect(both).toBeGreaterThan(300)
    expect(certain.jeff.slice(0, both)).toEqual(certain.jacob.slice(0, both))
  })

  it("can be won, with everything told once to each", () => {
    const taped = solve(LEVELS[0])
    const read = (who: Who, step: number) => taped[step]?.[who] ?? NO_BUTTONS
    let step = 0
    const told: GameEvent[] = []
    const local = createGame(
      LEVELS,
      () => ({ jeff: read("jeff", step), jacob: read("jacob", step++) }),
      (event) => told.push(event),
    )
    taped.forEach(() => local.step())
    const { games, events, run } = connect(read, { least: 2, most: 6 })
    run(taped.length + 60)

    const count = (list: GameEvent[], kind: string) =>
      list.filter((event) => event.kind === kind).length
    for (const who of ["jeff", "jacob"] as const) {
      expect(games[who].current()).toEqual(local.current())
      expect(games[who].elapsed()).toBe(local.elapsed())
      for (const kind of ["win", "checkpoint", "pull", "clutch"]) {
        expect(count(events[who], kind)).toBe(count(told, kind))
      }
    }
  })

  it("is the same for both with the Colossus in it, up to his fall", () => {
    const level = LEVELS.indexOf(COLOSSUS.level)
    const taped = solve(LEVELS[level])
    const { games, certain, events, run } = connect(
      (who, step) => taped[step]?.[who] ?? NO_BUTTONS,
      { least: 2, most: 11, level },
    )
    run(taped.length + 60)
    const both = Math.min(certain.jeff.length, certain.jacob.length)
    expect(both).toBeGreaterThanOrEqual(taped.length)
    expect(certain.jeff.slice(0, both)).toEqual(certain.jacob.slice(0, both))
    for (const who of ["jeff", "jacob"] as const) {
      expect(games[who].current().colossus?.fallenAt).not.toBeNull()
      expect(events[who].filter(({ kind }) => kind === "win")).toHaveLength(1)
    }
  })

  it("does at once what is pressed here", () => {
    const right = { ...NO_BUTTONS, right: true }
    const { games, run } = connect(
      (who) => (who === "jeff" ? right : NO_BUTTONS),
      { least: 10, most: 10 },
    )
    const start = games.jeff.current().players.jeff.x
    run(5)
    expect(games.jeff.current().players.jeff.x).toBeGreaterThan(start)
    expect(games.jacob.current().players.jeff.x).toBe(start)
  })

  it("starts over for both when one of them wants to", () => {
    const { games, restarts, run } = connect(mash, { least: 4, most: 4 })
    run(100)
    games.jacob.command("startOver")
    run(12)
    expect(restarts()).toBe(2)
    expect(games.jeff.elapsed()).toBeLessThan(12)
    expect(games.jacob.elapsed()).toBeLessThan(12)
  })

  it("waits for a player who is away, and then goes on", () => {
    const { games, certain, run } = connect(mash, { least: 2, most: 2 })
    run(30)
    run(100, ["jeff"])
    expect(games.jeff.isHeldUp()).toBe(true)
    const { step } = games.jeff.current()
    expect(step).toBeLessThan(40 + MAX_GUESSED)
    run(100)
    expect(certain.jeff.length).toBeGreaterThan(100)
    const both = Math.min(certain.jeff.length, certain.jacob.length)
    expect(certain.jeff.slice(0, both)).toEqual(certain.jacob.slice(0, both))
  })

  it("slows down only whoever is ahead", () => {
    const { games, run } = connect(mash, { least: 2, most: 2 })
    run(8, ["jeff"])
    run(60)
    expect(games.jeff.speed()).toBeLessThan(1)
    expect(games.jacob.speed()).toBe(1)
  })
})
