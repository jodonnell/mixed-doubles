import { describe, expect, it } from "vitest"
import type { GameEvent } from "@/src/session/events"
import {
  countScore,
  friendshipOf,
  NO_SCORE,
  starsOf,
  titleOf,
} from "@/src/session/score"

it("counts who lost the game for both, and who saved it", () => {
  const events: GameEvent[] = [
    { kind: "lose", who: "jeff", how: "fall" },
    { kind: "jump", who: "jacob" },
    { kind: "clutch", who: "jacob" },
    { kind: "lose", who: "jacob", how: "shot" },
    { kind: "win" },
    { kind: "lose", who: "jeff", how: "edge" },
  ]
  expect(events.reduce(countScore, NO_SCORE)).toMatchObject({
    losses: { jeff: 2, jacob: 1 },
    saves: { jeff: 0, jacob: 1 },
  })
})

describe("the results", () => {
  const lost = { kind: "lose", who: "jacob", how: "fall" } as const
  it("name whoever lost it more often", () => {
    const score = countScore(NO_SCORE, lost)
    expect(titleOf(score, "jacob")).not.toBe(titleOf(score, "jeff"))
  })

  it("get worse with each loss, and better with a save", () => {
    const once = countScore(NO_SCORE, lost)
    const saved = countScore(once, { kind: "clutch", who: "jeff" })
    expect(friendshipOf(once)).toBeLessThan(friendshipOf(NO_SCORE))
    expect(friendshipOf(saved)).toBeGreaterThan(friendshipOf(once))
    expect(starsOf(once)).toBeLessThan(starsOf(NO_SCORE))
  })
})
