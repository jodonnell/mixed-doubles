import type { Buttons } from "@/src/sim/buttons"
import type { Command } from "./run"

/** All that a player does in a step, as one number to send: a bit for each. */
export type Input = number

const BITS = {
  left: 1,
  right: 2,
  jump: 4,
  x: 8,
  y: 16,
  b: 32,
  grab: 64,
} as const
const ALL_BUTTONS = 127
const COMMANDS: Record<Command, number> = {
  restart: 128,
  startOver: 256,
  level1: 512,
  level2: 1024,
  level3: 2048,
  level4: 4096,
  level5: 8192,
  level6: 16384,
}
export const MAX_INPUT = 32767

export const toInput = (buttons: Buttons, command: Command | null): Input =>
  (buttons.left ? BITS.left : 0) |
  (buttons.right ? BITS.right : 0) |
  (buttons.jump ? BITS.jump : 0) |
  (buttons.x ? BITS.x : 0) |
  (buttons.y ? BITS.y : 0) |
  (buttons.b ? BITS.b : 0) |
  (buttons.grab ? BITS.grab : 0) |
  (command ? COMMANDS[command] : 0)

export const buttonsOf = (input: Input): Buttons => ({
  left: (input & BITS.left) !== 0,
  right: (input & BITS.right) !== 0,
  jump: (input & BITS.jump) !== 0,
  x: (input & BITS.x) !== 0,
  y: (input & BITS.y) !== 0,
  b: (input & BITS.b) !== 0,
  grab: (input & BITS.grab) !== 0,
})

export const commandOf = (input: Input): Command | null =>
  (Object.keys(COMMANDS) as Command[]).find(
    (command) => (input & COMMANDS[command]) !== 0,
  ) ?? null

/** What a player most likely does next: they go on as they are. */
export const guessAfter = (input: Input): Input => input & ALL_BUTTONS
