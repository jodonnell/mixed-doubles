import { expect, it } from "vitest"
import type { GameEvent } from "@/src/session/events"
import { countScore, NO_SCORE } from "@/src/session/score"

it("counts who lost the game for both, and who saved it", () => {
  const events: GameEvent[] = [
    { kind: "lose", who: "jeff", how: "fall" },
    { kind: "jump", who: "jacob" },
    { kind: "clutch", who: "jacob" },
    { kind: "lose", who: "jacob", how: "shot" },
    { kind: "win" },
    { kind: "lose", who: "jeff", how: "edge" },
  ]
  expect(events.reduce(countScore, NO_SCORE)).toEqual({
    losses: { jeff: 2, jacob: 1 },
    saves: { jeff: 0, jacob: 1 },
  })
})
