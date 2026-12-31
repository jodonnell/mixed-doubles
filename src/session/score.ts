import type { Both } from "@/src/sim/world"
import type { GameEvent } from "./events"

/** What each player did since the page was opened. */
export type Score = Readonly<{
  /** How often they lost the game for both. */
  losses: Both<number>
  /** How often they saved the other one at the last moment. */
  saves: Both<number>
  /** How often they turned into something. */
  forms: Both<number>
}>

export const NO_SCORE: Score = {
  losses: { jeff: 0, jacob: 0 },
  saves: { jeff: 0, jacob: 0 },
  forms: { jeff: 0, jacob: 0 },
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
  if (event.kind === "transform") {
    return { ...score, forms: oneMore(score.forms, event.who) }
  }
  return score
}

/** What each has earned to be called, given what both did. */
export const titleOf = (score: Score, who: keyof Both<number>): string => {
  const other = who === "jeff" ? "jacob" : "jeff"
  if (score.losses[who] > score.losses[other]) return "Walking Liability"
  if (score.saves[who] > score.saves[other]) return "Lifesaver"
  if (score.forms[who] > score.forms[other]) {
    return who === "jeff" ? "Master Architect" : "Shape Machine"
  }
  return score.losses[who] === 0 ? "Suspiciously Good" : "Moral Support"
}

/** Losses strain it, most of all if they are all by one of the two. Saves mend it. */
export const friendshipOf = ({ losses, saves }: Score): number => {
  const strain =
    losses.jeff + losses.jacob + 2 * Math.abs(losses.jeff - losses.jacob)
  const mended = 100 - 4 * strain + 3 * (saves.jeff + saves.jacob)
  return Math.max(1, Math.min(100, mended))
}

/** From one to three, for how rarely they lost on the way. */
export const starsOf = ({ losses }: Score): number => {
  const count = losses.jeff + losses.jacob
  return count === 0 ? 3 : count <= 5 ? 2 : 1
}
