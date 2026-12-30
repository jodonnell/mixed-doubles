import { NO_BUTTONS, type Buttons } from "@/src/sim/buttons"
import type { Both } from "@/src/sim/world"

/** How far the stick must go. Few come to rest right in the middle. */
const STICK_MOVES = 0.35

/** The places of buttons in the standard layout, which browsers give them. */
const BUTTONS = {
  left: [14],
  right: [15],
  jump: [0],
  transform: [2, 3, 7],
  grab: [1, 4, 5],
} as const
export const START_BUTTON = 9

const readGamepad = (gamepad: Gamepad | null | undefined): Buttons => {
  if (!gamepad) return NO_BUTTONS
  const isDown = (places: readonly number[]) =>
    places.some((place) => gamepad.buttons[place]?.pressed ?? false)
  const [stick = 0] = gamepad.axes
  return {
    left: isDown(BUTTONS.left) || stick < -STICK_MOVES,
    right: isDown(BUTTONS.right) || stick > STICK_MOVES,
    jump: isDown(BUTTONS.jump),
    transform: isDown(BUTTONS.transform),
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
