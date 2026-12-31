import { NO_BUTTONS, type Buttons } from "@/src/sim/buttons"
import type { Both } from "@/src/sim/world"

/** How far the stick must go. Few come to rest right in the middle. */
const STICK_MOVES = 0.35

/** The places of buttons in the standard layout, which browsers give them. */
const BUTTONS = {
  left: [14],
  right: [15],
  jump: [0],
  x: [2],
  y: [3],
  b: [1],
  grab: [4, 5, 7],
} as const
export const START_BUTTON = 9
/** Select, or whatever is left of the middle. */
export const MENU_BUTTON = 8

const readGamepad = (gamepad: Gamepad | null | undefined): Buttons => {
  if (!gamepad) return NO_BUTTONS
  const isDown = (places: readonly number[]) =>
    places.some((place) => gamepad.buttons[place]?.pressed ?? false)
  const [stick = 0] = gamepad.axes
  return {
    left: isDown(BUTTONS.left) || stick < -STICK_MOVES,
    right: isDown(BUTTONS.right) || stick > STICK_MOVES,
    jump: isDown(BUTTONS.jump),
    x: isDown(BUTTONS.x),
    y: isDown(BUTTONS.y),
    b: isDown(BUTTONS.b),
    grab: isDown(BUTTONS.grab),
  }
}

/** One gamepad is for Jacob, whose keys are the worse ones. Of two, Jeff has the first. */
export const readGamepads = (
  gamepads: readonly (Gamepad | null)[],
): Both<Buttons> => {
  const [first, second] = gamepads.filter((each) => each?.connected)
  return second
    ? { jeff: readGamepad(first), jacob: readGamepad(second) }
    : { jeff: NO_BUTTONS, jacob: readGamepad(first) }
}
