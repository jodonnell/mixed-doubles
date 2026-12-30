import { findEvents, type GameEvent } from "./events"
import type { Buttons } from "@/src/sim/buttons"
import type { Level } from "@/src/sim/level"
import { createWorld, stepWorld, type Both, type World } from "@/src/sim/world"

export type Game = Readonly<{
  step: () => void
  restart: () => void
  /** The world a step ago. What is drawn lies between it and the current one. */
  previous: () => World
  current: () => World
}>

/** Both players on this computer. */
export const createGame = (
  level: Level,
  readButtons: () => Both<Buttons>,
  onEvent: (event: GameEvent) => void = () => {},
): Game => {
  let current = createWorld(level)
  let previous = current
  return {
    step() {
      previous = current
      current = stepWorld(level, current, readButtons())
      findEvents(previous, current).forEach(onEvent)
    },
    restart() {
      current = createWorld(level)
      previous = current
    },
    previous: () => previous,
    current: () => current,
  }
}
