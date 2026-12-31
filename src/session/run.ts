import type { Buttons } from "@/src/sim/buttons"
import type { Level } from "@/src/sim/level"
import { createWorld, stepWorld, type Both, type World } from "@/src/sim/world"

/** What a player can ask for besides moving. */
export type Command = "restart" | "startOver"

/** Tries at the level, one after the other. It is never changed in place. */
export type Run = Readonly<{
  world: World
  /** How many steps went by since the start of the level, lost ones as well. */
  elapsed: number
  /** Whether nobody has pressed a button since the last start. */
  isWaiting: boolean
}>

export const startRun = (
  level: Level,
  checkpoint: number | null = null,
  elapsed = 0,
): Run => ({ world: createWorld(level, checkpoint), elapsed, isWaiting: true })

/** After a win there is nothing to go on with but a new game. */
export const commandRun = (level: Level, run: Run, command: Command): Run =>
  command === "startOver" || run.world.outcome?.isWon
    ? startRun(level)
    : startRun(level, run.world.checkpoint, run.elapsed)

const isAnyDown = (buttons: Buttons) => Object.values(buttons).some(Boolean)

/** It is the same run as before while nothing goes on. */
export const stepRun = (
  level: Level,
  run: Run,
  buttons: Both<Buttons>,
): Run => {
  const isPressed = isAnyDown(buttons.jeff) || isAnyDown(buttons.jacob)
  if (run.isWaiting && !isPressed) return run
  const world = stepWorld(level, run.world, buttons)
  if (world === run.world) return run
  return { world, elapsed: run.elapsed + 1, isWaiting: false }
}

/** Whether a run has just started again. */
export const isRestart = (before: Run, after: Run): boolean =>
  before !== after && after.isWaiting
