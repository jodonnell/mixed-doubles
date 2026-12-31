import type { Buttons } from "@/src/sim/buttons"
import type { Both } from "@/src/sim/world"
import { readGamepads, START_BUTTON } from "./gamepads"
import type { Keyboard } from "./keyboard"

const either = (a: Buttons, b: Buttons): Buttons => ({
  left: a.left || b.left,
  right: a.right || b.right,
  jump: a.jump || b.jump,
  x: a.x || b.x,
  y: a.y || b.y,
  b: a.b || b.b,
  grab: a.grab || b.grab,
})

export type Controls = Readonly<{
  read: () => Both<Buttons>
  /** All of it for one player, who has this computer to themselves. */
  readAll: () => Buttons
  /** Looks for a press of Start, which steps don't see while the game is paused. */
  poll: () => void
}>

/** Keyboard and gamepads together: whatever is pressed on either counts. */
export const createControls = (
  keyboard: Keyboard,
  onStart: () => void,
): Controls => {
  let wasStartDown = false
  const read = () => {
    const keys = keyboard.read()
    const pads = readGamepads(navigator.getGamepads())
    return {
      jeff: either(keys.jeff, pads.jeff),
      jacob: either(keys.jacob, pads.jacob),
    }
  }
  return {
    read,
    readAll() {
      const { jeff, jacob } = read()
      return either(jeff, jacob)
    },
    poll() {
      const isStartDown = navigator
        .getGamepads()
        .some((pad) => pad?.buttons[START_BUTTON]?.pressed)
      if (isStartDown && !wasStartDown) onStart()
      wasStartDown = isStartDown
    },
  }
}
