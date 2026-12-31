import { Container, Graphics } from "pixi.js"
import { friendshipOf, starsOf, titleOf, type Score } from "@/src/session/score"
import { STEPS_PER_SECOND } from "@/src/sim/pace"
import type { Outcome, Who } from "@/src/sim/world"
import { COLORS } from "./palette"
import { line, words } from "./words"

const WIDTH = 500
const HEIGHT = 262
/** It lets the mishap be seen first. */
const WAIT_SECONDS = 0.7
const NAMES: Record<Who, string> = { jeff: "Jeff", jacob: "Jacob" }

/** They take turns, so that losing often stays bearable. */
const REMARKS = {
  edge: [
    "The void says thank you.",
    "Slow and steady. Mostly slow.",
    "Yum.",
    "Left is lava. Always was.",
  ],
  fall: [
    "Gravity wins again.",
    "It was a pit all along.",
    "Mind the gap.",
    "Bold choice of shortcut.",
  ],
  spikes: [
    "Pointy side up. Noted.",
    "Acupuncture, but worse.",
    "They were there the whole time.",
    "Ow. Also: ow.",
  ],
  rock: [
    "It only wanted a hug.",
    "It shook its head. That was the hint.",
    "Look up more.",
    "Geology: one. You: none.",
  ],
  fist: [
    "He says he didn't see you there.",
    "Now available as a poster.",
    "The shadow was the hint.",
    "High five! Low five. Very low.",
  ],
  boulder: [
    "Look back now and then.",
    "Bowled over.",
    "A strike! For the other team.",
    "He never misses twice.",
  ],
  shot: [
    "That's what shields are for.",
    "Caught it. With the face.",
    "Return to sender.",
    "The cannon had right of way.",
  ],
}
const HAPPENED = {
  edge: "got eaten",
  fall: "fell in",
  shot: "got shot",
  rock: "met a rock",
  fist: "got flattened",
  boulder: "got bowled over",
  spikes: "found the spikes",
}

/** How a game went, once it has ended. */
export type Result = Readonly<{
  outcome: Outcome
  /** How many steps it took. */
  steps: number
  /** The fewest steps that a win took, if there was one. */
  best: number | null
  isRecord: boolean
  isLastLevel: boolean
  score: Score
}>

export type EndCard = Readonly<{
  container: Container
  /** `ended` is how many seconds ago the game ended. */
  draw: (result: Result | null, ended: number) => void
}>

const inSeconds = (steps: number) =>
  `${(steps / STEPS_PER_SECOND).toFixed(1)} s`

const remarkOn = ({ outcome, isRecord, score }: Result): string => {
  const losses = score.losses.jeff + score.losses.jacob
  if (!outcome.isWon) {
    const remarks = REMARKS[outcome.how]
    return remarks[losses % remarks.length]
  }
  if (losses === 0) return "First try. Show-offs."
  return isRecord ? "A new record!" : "Friendship: still intact."
}

const timeOf = ({ outcome, steps, best }: Result): string => {
  const record = best === null ? "" : `   Best ${inSeconds(best)}`
  return `${outcome.isWon ? "Time" : "So far"} ${inSeconds(steps)}${record}`
}

export const createEndCard = (): EndCard => {
  const container = new Container()
  container.visible = false
  container.pivot.y = HEIGHT / 2
  let shown: Result | null = null

  /** On the upper edge of the card. */
  const drawStars = (count: number) => {
    const stars = new Graphics()
    for (const i of [0, 1, 2]) {
      const size = i === 1 ? 25 : 20
      stars
        .star((i - 1) * 54, i === 1 ? -9 : 0, 5, size)
        .fill(i < count ? COLORS.jeffHat : COLORS.metal)
        .stroke({ width: 3, color: COLORS.ink })
    }
    container.addChild(stars)
  }

  const fill = (result: Result) => {
    for (const child of container.removeChildren()) {
      child.destroy({ children: true })
    }
    const { outcome, score } = result
    const color = outcome.isWon ? COLORS.good : COLORS[outcome.who]
    const title = outcome.isWon
      ? "You both made it!"
      : `${NAMES[outcome.who]} ${HAPPENED[outcome.how]}`
    const add = (item: Container, y: number) => {
      item.position.set(-item.width / 2, y)
      container.addChild(item)
    }
    const of = (who: Who) =>
      `${NAMES[who]}, ${titleOf(score, who)}:   ${score.forms[who]} forms   ` +
      `${score.saves[who]} saves   ${score.losses[who]} blunders`
    container.addChild(
      new Graphics()
        .roundRect(-WIDTH / 2 + 6, 8, WIDTH, HEIGHT, 20)
        .fill({ color: COLORS.void, alpha: 0.5 })
        .roundRect(-WIDTH / 2, 0, WIDTH, HEIGHT, 20)
        .fill({ color: COLORS.ink, alpha: 0.95 })
        .stroke({ width: 4, color }),
    )
    add(words(title, 40, color), 12)
    add(words(remarkOn(result), 19), 68)
    add(words(timeOf(result), 17, COLORS.jeffHat), 102)
    add(words(of("jeff"), 15, COLORS.jeff), 130)
    add(words(of("jacob"), 15, COLORS.jacob), 152)
    add(words(`Friendship integrity: ${friendshipOf(score)}%`, 16), 178)
    if (outcome.isWon) drawStars(starsOf(score))
    const next = result.isLastLevel ? "[R] play it all again" : "[R] next level"
    const again = outcome.isWon ? next : "[R] go on   [T] start over"
    add(line(again, 19), 214)
  }

  return {
    container,
    draw(result, ended) {
      const since = ended - WAIT_SECONDS
      container.visible = result !== null && since >= 0
      if (!result || !container.visible) return
      if (shown !== result) fill(result)
      shown = result
      // It pops up a little too large, and settles.
      const part = Math.min(1, since / 0.28)
      container.scale.set(part + Math.sin(part * Math.PI) * 0.18)
    },
  }
}
