import { findEvents, type GameEvent } from "./events"
import { STEPS_PER_SECOND } from "@/src/sim/pace"
import type { Buttons } from "@/src/sim/buttons"
import type { Level } from "@/src/sim/level"
import { createWorld, stepWorld, type Both, type World } from "@/src/sim/world"

/** How many steps are remembered: enough to see again how it was lost. */
const HISTORY_STEPS = 2.5 * STEPS_PER_SECOND

export type Game = Readonly<{
  step: () => void
  /** Goes on from the last checkpoint. */
  restart: () => void
  /** Goes back to the start of the level. */
  startOver: () => void
  /** How many steps went by since the start, lost ones as well. */
  elapsed: () => number
  /** The world a step ago. What is drawn lies between it and the current one. */
  previous: () => World
  current: () => World
  /** The worlds of the last steps, up to the current one. */
  history: () => readonly World[]
  /** Whether nobody has pressed a button since the start. */
  isWaiting: () => boolean
}>

const isAnyDown = (buttons: Buttons) => Object.values(buttons).some(Boolean)

/** Both players on this computer. It waits for the first press of a button. */
export const createGame = (
  level: Level,
  readButtons: () => Both<Buttons>,
  onEvent: (event: GameEvent) => void = () => {},
): Game => {
  let current = createWorld(level)
  let previous = current
  let history = [current]
  let isWaiting = true
  let elapsed = 0
  const startAt = (checkpoint: number | null) => {
    current = createWorld(level, checkpoint)
    previous = current
    history = [current]
    isWaiting = true
  }
  return {
    step() {
      const buttons = readButtons()
      isWaiting &&= !isAnyDown(buttons.jeff) && !isAnyDown(buttons.jacob)
      if (isWaiting) return
      previous = current
      current = stepWorld(level, current, buttons)
      if (current === previous) return
      elapsed += 1
      history.push(current)
      if (history.length > HISTORY_STEPS) history.shift()
      findEvents(level, previous, current).forEach(onEvent)
    },
    restart: () => startAt(current.checkpoint),
    startOver() {
      startAt(null)
      elapsed = 0
    },
    elapsed: () => elapsed,
    previous: () => previous,
    current: () => current,
    history: () => history,
    isWaiting: () => isWaiting,
  }
}
