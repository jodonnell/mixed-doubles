import { STEPS_PER_SECOND } from "@/src/sim/pace"
import type { World } from "@/src/sim/world"

const SPEED = 0.45
/** How long the ending is shown before it starts again, in seconds. */
const ENDING_SECONDS = 1.6

export type Replay = Readonly<{
  advance: (seconds: number) => void
  previous: () => World
  current: () => World
  /** How far it is between the two, from 0 to 1. */
  alpha: () => number
}>

/** Shows the last steps of a game again and again, in slow motion. */
export const createReplay = (
  history: readonly World[],
  onStep: (previous: World, current: World) => void = () => {},
): Replay => {
  const last = history.length - 1
  /** The step that it is on its way to, and how far it has come. */
  let index = Math.min(1, last)
  let alpha = 0
  let ended = 0
  return {
    advance(seconds) {
      alpha += seconds * STEPS_PER_SECOND * SPEED
      while (alpha >= 1 && index < last) {
        alpha -= 1
        index += 1
        onStep(history[index - 1], history[index])
      }
      if (index < last) return
      alpha = Math.min(1, alpha)
      ended += seconds
      if (ended < ENDING_SECONDS) return
      index = Math.min(1, last)
      alpha = 0
      ended = 0
    },
    previous: () => history[Math.max(0, index - 1)],
    current: () => history[index],
    alpha: () => alpha,
  }
}
