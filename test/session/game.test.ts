import { describe, expect, it } from "vitest"
import { createGame } from "@/src/session/game"
import { NO_BUTTONS } from "@/src/sim/buttons"
import { parseLevel } from "@/src/sim/level"

const level = parseLevel(["............", "..A..G......", "############"], 1)
const read = () => ({ jeff: { ...NO_BUTTONS, right: true }, jacob: NO_BUTTONS })

describe("a game", () => {
  it("keeps the world of the step before, to draw between the two", () => {
    const game = createGame([level], read)
    game.step()
    const first = game.current()
    game.step()
    expect(game.previous()).toBe(first)
    expect(game.current().players.jeff.x).toBeGreaterThan(first.players.jeff.x)
  })

  it("waits until somebody presses a button", () => {
    let right = false
    const game = createGame([level], () => ({
      jeff: { ...NO_BUTTONS, right },
      jacob: NO_BUTTONS,
    }))
    const start = game.current()
    game.step()
    expect(game.isWaiting()).toBe(true)
    expect(game.current()).toBe(start)
    right = true
    game.step()
    right = false
    game.step()
    expect(game.isWaiting()).toBe(false)
    expect(game.current().step).toBe(2)
    game.command("restart")
    expect(game.isWaiting()).toBe(true)
  })

  it("remembers its last steps, up to the ending", () => {
    const pit = parseLevel(["......", "A.G...", "#....."], 0)
    const game = createGame([pit], read)
    while (!game.current().outcome) game.step()
    const end = game.current()
    for (let i = 0; i < 10; i += 1) game.step()
    const history = game.history()
    expect(history.at(-1)).toBe(end)
    expect(history.filter(({ outcome }) => outcome)).toHaveLength(1)
    history
      .slice(1)
      .forEach((world, i) => expect(world.step).toBe(history[i].step + 1))
    game.command("restart")
    expect(game.history()).toHaveLength(1)
  })

  it("goes on from the last checkpoint, while its time runs on", () => {
    const far = parseLevel(
      ["....................", "A.G...K.............", "############........"],
      0,
    )
    const right = { ...NO_BUTTONS, right: true }
    const game = createGame([far], () => ({ jeff: right, jacob: right }))
    while (!game.current().outcome) game.step()
    const steps = game.elapsed()
    game.command("restart")
    expect(game.current().checkpoint).toBe(0)
    game.step()
    expect(game.elapsed()).toBe(steps + 1)
    game.command("startOver")
    expect(game.current().checkpoint).toBeNull()
    expect(game.elapsed()).toBe(0)
  })

  it("starts over at once", () => {
    const game = createGame([level], read)
    const start = game.current()
    game.step()
    game.step()
    game.command("restart")
    expect(game.current()).toEqual(start)
    expect(game.previous()).toEqual(start)
  })

  it("goes to the next level after a win, and to any that is chosen", () => {
    const short = parseLevel(["......", "AGF...", "######"], 0)
    const right = { ...NO_BUTTONS, right: true }
    const game = createGame([short, level, short], () => ({
      jeff: right,
      jacob: right,
    }))
    while (!game.current().outcome) game.step()
    game.command("restart")
    expect(game.level()).toBe(1)
    expect(game.elapsed()).toBe(0)
    game.command("level3")
    expect(game.level()).toBe(2)
  })
})
