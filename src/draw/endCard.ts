import { Container, Graphics } from "pixi.js"
import type { Blame } from "@/src/session/blame"
import type { Outcome, Who } from "@/src/sim/world"
import { COLORS } from "./palette"
import { line, words } from "./words"

const WIDTH = 480
const HEIGHT = 214
/** It lets the mishap be seen first. */
const WAIT_SECONDS = 0.45
const NAMES: Record<Who, string> = { jeff: "Jeff", jacob: "Jacob" }

/** They take turns, so that losing often stays bearable. */
const REMARKS = {
  edge: ["The void says thank you.", "Slow and steady. Mostly slow.", "Yum."],
  fall: ["Gravity wins again.", "It was a pit all along.", "Mind the gap."],
  shot: [
    "That's what shields are for.",
    "Caught it. With the face.",
    "Return to sender.",
  ],
}
const HAPPENED = {
  edge: "got eaten",
  fall: "fell in",
  shot: "got shot",
}

export type EndCard = Readonly<{
  container: Container
  /** `ended` is how many seconds ago the game ended. */
  draw: (outcome: Outcome | null, ended: number, blame: Blame) => void
}>

export const createEndCard = (): EndCard => {
  const container = new Container()
  container.visible = false
  let shown: Outcome | null = null

  const fill = (outcome: Outcome, blame: Blame) => {
    for (const child of container.removeChildren()) {
      child.destroy({ children: true })
    }
    const losses = blame.jeff + blame.jacob
    const color = outcome.isWon ? COLORS.good : COLORS[outcome.who]
    const title = outcome.isWon
      ? "You both made it!"
      : `${NAMES[outcome.who]} ${HAPPENED[outcome.how]}`
    const remark = outcome.isWon
      ? losses === 0
        ? "First try. Show-offs."
        : "Friendship: still intact."
      : REMARKS[outcome.how][losses % 3]
    const add = (item: Container, y: number) => {
      item.position.set(-item.width / 2, y)
      container.addChild(item)
    }
    container.addChild(
      new Graphics()
        .roundRect(-WIDTH / 2, 0, WIDTH, HEIGHT, 20)
        .fill({ color: COLORS.ink, alpha: 0.92 })
        .stroke({ width: 4, color }),
    )
    add(words(title, 40, color), 14)
    add(words(remark, 19), 72)
    add(
      words(`Blame so far: Jeff ${blame.jeff}, Jacob ${blame.jacob}`, 17),
      112,
    )
    add(line("[R] go again   [M] sound", 19), 160)
    container.pivot.y = HEIGHT / 2
  }

  return {
    container,
    draw(outcome, ended, blame) {
      const since = ended - WAIT_SECONDS
      container.visible = outcome !== null && since >= 0
      if (!outcome || !container.visible) {
        shown = null
        return
      }
      if (shown !== outcome) fill(outcome, blame)
      shown = outcome
      // It pops up a little too large, and settles.
      const part = Math.min(1, since / 0.28)
      container.scale.set(part + Math.sin(part * Math.PI) * 0.18)
    },
  }
}
