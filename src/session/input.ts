import type { Buttons } from "@/src/sim/buttons"
import type { Command } from "./run"

/** All that a player does in a step, as one number to send: a bit for each. */
export type Input = number

const BITS = { left: 1, right: 2, jump: 4, transform: 8, grab: 16 } as const
const ALL_BUTTONS = 31
const COMMANDS: Record<Command, number> = { restart: 32, startOver: 64 }
export const MAX_INPUT = 127

export const toInput = (buttons: Buttons, command: Command | null): Input =>
  (buttons.left ? BITS.left : 0) |
  (buttons.right ? BITS.right : 0) |
  (buttons.jump ? BITS.jump : 0) |
  (buttons.transform ? BITS.transform : 0) |
  (buttons.grab ? BITS.grab : 0) |
  (command ? COMMANDS[command] : 0)

export const buttonsOf = (input: Input): Buttons => ({
  left: (input & BITS.left) !== 0,
  right: (input & BITS.right) !== 0,
  jump: (input & BITS.jump) !== 0,
  transform: (input & BITS.transform) !== 0,
  grab: (input & BITS.grab) !== 0,
})

export const commandOf = (input: Input): Command | null => {
  if (input & COMMANDS.startOver) return "startOver"
  return input & COMMANDS.restart ? "restart" : null
}

/** What a player most likely does next: they go on as they are. */
export const guessAfter = (input: Input): Input => input & ALL_BUTTONS
