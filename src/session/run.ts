import type { Buttons } from "@/src/sim/buttons"
import type { Level } from "@/src/sim/level"
import { createWorld, stepWorld, type Both, type World } from "@/src/sim/world"

/** To choose a level, in their order. */
export const LEVEL_COMMANDS = [
  "level1",
  "level2",
  "level3",
  "level4",
  "level5",
  "level6",
] as const
/** What a player can ask for besides moving. */
export type Command = "restart" | "startOver" | (typeof LEVEL_COMMANDS)[number]

/** Tries at a level, one after the other. It is never changed in place. */
export type Run = Readonly<{
  /** Which of the levels it is, from 0. */
  level: number
  world: World
  /** How many steps went by since the start of the level, lost ones as well. */
  elapsed: number
  /** Whether nobody has pressed a button since the last start. */
  isWaiting: boolean
}>

export const startRun = (
  levels: readonly Level[],
  level = 0,
  checkpoint: number | null = null,
  elapsed = 0,
): Run => ({
  level,
  world: createWorld(levels[level], checkpoint),
  elapsed,
  isWaiting: true,
})

/** After a win there is nothing to go on with but the next level. */
export const commandRun = (
  levels: readonly Level[],
  { level, world, elapsed }: Run,
  command: Command,
): Run => {
  if (command === "startOver") return startRun(levels, level)
  const chosen = LEVEL_COMMANDS.findIndex((each) => each === command)
  if (chosen >= 0) return startRun(levels, Math.min(chosen, levels.length - 1))
  return world.outcome?.isWon
    ? startRun(levels, (level + 1) % levels.length)
    : startRun(levels, level, world.checkpoint, elapsed)
}

const isAnyDown = (buttons: Buttons) => Object.values(buttons).some(Boolean)

/** It is the same run as before while nothing goes on. */
export const stepRun = (
  levels: readonly Level[],
  run: Run,
  buttons: Both<Buttons>,
): Run => {
  const isPressed = isAnyDown(buttons.jeff) || isAnyDown(buttons.jacob)
  if (run.isWaiting && !isPressed) return run
  const world = stepWorld(levels[run.level], run.world, buttons)
  if (world === run.world) return run
  return { level: run.level, world, elapsed: run.elapsed + 1, isWaiting: false }
}

/** Whether a run has just started again. */
export const isRestart = (before: Run, after: Run): boolean =>
  before !== after && after.isWaiting
