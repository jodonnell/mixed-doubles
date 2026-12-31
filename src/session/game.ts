import type { Buttons } from "@/src/sim/buttons"
import type { Level } from "@/src/sim/level"
import { STEPS_PER_SECOND } from "@/src/sim/pace"
import type { Both, World } from "@/src/sim/world"
import { findEvents, type GameEvent } from "./events"
import { commandRun, startRun, stepRun, type Command } from "./run"

/** How many steps are remembered: enough to see again how it was lost. */
export const HISTORY_STEPS = 5 * STEPS_PER_SECOND

export type Game = Readonly<{
  /** Which level is played, from 0. */
  level: () => number
  command: (command: Command) => void
  step: () => void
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

/** Both players on this computer. It waits for the first press of a button. */
export const createGame = (
  levels: readonly Level[],
  readButtons: () => Both<Buttons>,
  onEvent: (event: GameEvent) => void = () => {},
  onRestart: () => void = () => {},
): Game => {
  let run = startRun(levels)
  let previous = run.world
  let history = [run.world]
  const command = (wanted: Command) => {
    run = commandRun(levels, run, wanted)
    previous = run.world
    history = [run.world]
    onRestart()
  }
  return {
    step() {
      const next = stepRun(levels, run, readButtons())
      previous = run.world
      if (next === run) return
      run = next
      history.push(run.world)
      if (history.length > HISTORY_STEPS) history.shift()
      findEvents(levels[run.level], previous, run.world).forEach(onEvent)
    },
    level: () => run.level,
    command,
    elapsed: () => run.elapsed,
    previous: () => previous,
    current: () => run.world,
    history: () => history,
    isWaiting: () => run.isWaiting,
  }
}
