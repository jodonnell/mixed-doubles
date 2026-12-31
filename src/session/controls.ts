import type { Buttons } from "@/src/sim/buttons"
import type { Both } from "@/src/sim/world"
import { MENU_BUTTON, readGamepads, START_BUTTON } from "./gamepads"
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
  /** Looks for a press of Start or Select, which steps don't see during a pause. */
  poll: () => void
  /** Overlooks the gamepads until all is let go: what closed the menu isn't a jump. */
  ignoreHeld: () => void
}>

/** Keyboard and gamepads together: whatever is pressed on either counts. */
export const createControls = (
  keyboard: Keyboard,
  onStart: () => void,
  onMenu: () => void,
): Controls => {
  let wasStartDown = false
  let wasMenuDown = false
  let isIgnoring = false
  const isDown = (button: number) =>
    navigator.getGamepads().some((pad) => pad?.buttons[button]?.pressed)
  const read = () => {
    const keys = keyboard.read()
    const pads = readGamepads(navigator.getGamepads())
    if (isIgnoring) {
      const all = Object.values(either(pads.jeff, pads.jacob))
      isIgnoring = all.some(Boolean)
      if (isIgnoring) return keys
    }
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
      const isStartDown = isDown(START_BUTTON)
      const isMenuDown = isDown(MENU_BUTTON)
      if (isStartDown && !wasStartDown) onStart()
      if (isMenuDown && !wasMenuDown) onMenu()
      wasStartDown = isStartDown
      wasMenuDown = isMenuDown
    },
    ignoreHeld: () => (isIgnoring = true),
  }
}
