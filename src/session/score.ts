import type { Both } from "@/src/sim/world"
import type { GameEvent } from "./events"

/** What each player did since the page was opened. */
export type Score = Readonly<{
  /** How often they lost the game for both. */
  losses: Both<number>
  /** How often they saved the other one at the last moment. */
  saves: Both<number>
}>

export const NO_SCORE: Score = {
  losses: { jeff: 0, jacob: 0 },
  saves: { jeff: 0, jacob: 0 },
}

const oneMore = (counts: Both<number>, who: keyof Both<number>) => ({
  ...counts,
  [who]: counts[who] + 1,
})

export const countScore = (score: Score, event: GameEvent): Score => {
  if (event.kind === "lose") {
    return { ...score, losses: oneMore(score.losses, event.who) }
  }
  if (event.kind === "clutch") {
    return { ...score, saves: oneMore(score.saves, event.who) }
  }
  return score
}
