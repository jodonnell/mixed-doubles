// @vitest-environment jsdom
import { beforeEach, expect, it, vi } from "vitest"
import { createControls } from "@/src/session/controls"
import { MENU_BUTTON, START_BUTTON } from "@/src/session/gamepads"
import { NO_BUTTONS } from "@/src/sim/buttons"

const JUMP = 0
let down: number[] = []
const onStart = vi.fn()
const onMenu = vi.fn()
const keyboard = {
  read: () => ({ jeff: NO_BUTTONS, jacob: NO_BUTTONS }),
  stop: () => {},
}
beforeEach(() => {
  down = []
  onStart.mockClear()
  onMenu.mockClear()
  vi.stubGlobal("navigator", {
    getGamepads: () => [
      {
        connected: true,
        axes: [0, 0],
        buttons: Array.from({ length: 17 }, (_, i) => ({
          pressed: down.includes(i),
        })),
      },
    ],
  })
})

it("tells once of a press of Start or Select", () => {
  const controls = createControls(keyboard, onStart, onMenu)
  down = [START_BUTTON]
  controls.poll()
  controls.poll()
  down = [MENU_BUTTON]
  controls.poll()
  controls.poll()
  expect(onStart).toHaveBeenCalledTimes(1)
  expect(onMenu).toHaveBeenCalledTimes(1)
})

it("doesn't jump with the press that closed the menu", () => {
  const controls = createControls(keyboard, onStart, onMenu)
  down = [JUMP]
  controls.ignoreHeld()
  expect(controls.read().jacob.jump).toBe(false)
  expect(controls.read().jacob.jump).toBe(false)
  down = []
  controls.read()
  down = [JUMP]
  expect(controls.read().jacob.jump).toBe(true)
})
