import { expect, it } from "vitest"
import { createGame } from "@/src/session/game"
import { createReplay } from "@/src/session/replay"
import { NO_BUTTONS } from "@/src/sim/buttons"
import { parseLevel } from "@/src/sim/level"
import { STEPS_PER_SECOND } from "@/src/sim/pace"

const lost = () => {
  const level = parseLevel(["......", "A.G...", "###..."], 0)
  const game = createGame([level], () => ({
    jeff: NO_BUTTONS,
    jacob: { ...NO_BUTTONS, right: true },
  }))
  while (!game.current().outcome) game.step()
  return game.history()
}

it("goes from the first remembered step to the ending, slower than it was", () => {
  const history = lost()
  const replay = createReplay(history)
  expect(replay.previous()).toBe(history[0])
  replay.advance((history.length - 1) / STEPS_PER_SECOND)
  expect(replay.current().outcome).toBeNull()
  for (let i = 0; i < 600 && !replay.current().outcome; i += 1) {
    replay.advance(1 / 60)
  }
  expect(replay.current()).toBe(history.at(-1))
})

it("shows the ending for a while, and starts again", () => {
  const history = lost()
  const replay = createReplay(history)
  while (!replay.current().outcome) replay.advance(1 / 60)
  replay.advance(1 / 60)
  expect(replay.current().outcome).not.toBeNull()
  for (let i = 0; i < 600 && replay.current().outcome; i += 1) {
    replay.advance(1 / 60)
  }
  expect(replay.previous()).toBe(history[0])
})
