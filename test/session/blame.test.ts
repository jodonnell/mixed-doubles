import { expect, it } from "vitest"
import { countBlame, NO_BLAME } from "@/src/session/blame"

it("counts how often each player lost the game for both", () => {
  const blame = [
    { kind: "lose", who: "jeff", how: "fall" } as const,
    { kind: "jump", who: "jacob" } as const,
    { kind: "lose", who: "jacob", how: "shot" } as const,
    { kind: "win" } as const,
    { kind: "lose", who: "jeff", how: "edge" } as const,
  ].reduce(countBlame, NO_BLAME)
  expect(blame).toEqual({ jeff: 2, jacob: 1 })
})
