// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it } from "vitest"
import { createKeyboard, type Keyboard } from "@/src/session/keyboard"
import { NO_BUTTONS } from "@/src/sim/buttons"

const press = (code: string, init: KeyboardEventInit = {}) => {
  const event = new KeyboardEvent("keydown", {
    code,
    cancelable: true,
    ...init,
  })
  window.dispatchEvent(event)
  return event
}
const release = (code: string) =>
  window.dispatchEvent(new KeyboardEvent("keyup", { code }))

describe("the keyboard", () => {
  let keyboard: Keyboard
  let restarts = 0
  let mutes = 0
  let pauses = 0
  let fresh = 0
  let menus = 0
  beforeEach(() => {
    restarts = 0
    mutes = 0
    pauses = 0
    fresh = 0
    menus = 0
    keyboard = createKeyboard({
      onRestart: () => (restarts += 1),
      onMute: () => (mutes += 1),
      onStartOver: () => (fresh += 1),
      onPause: () => (pauses += 1),
      onMenu: () => (menus += 1),
    })
  })
  afterEach(() => keyboard.stop())

  it("has keys for both players at once", () => {
    press("KeyD")
    press("ArrowUp")
    expect(keyboard.read()).toEqual({
      jeff: { ...NO_BUTTONS, right: true },
      jacob: { ...NO_BUTTONS, jump: true },
    })
    release("KeyD")
    expect(keyboard.read().jeff).toEqual(NO_BUTTONS)
  })

  it("doesn't miss a key that is let go before it is read", () => {
    press("KeyW")
    release("KeyW")
    expect(keyboard.read().jeff.jump).toBe(true)
    expect(keyboard.read().jeff.jump).toBe(false)
  })

  it("lets go of everything when the window loses the keyboard", () => {
    press("KeyS")
    keyboard.read()
    window.dispatchEvent(new Event("blur"))
    expect(keyboard.read().jeff).toEqual(NO_BUTTONS)
  })

  it("restarts once for each press", () => {
    press("KeyR")
    press("KeyR", { repeat: true })
    expect(restarts).toBe(1)
  })

  it("mutes once for each press", () => {
    press("KeyM")
    press("KeyM", { repeat: true })
    expect(mutes).toBe(1)
    expect(restarts).toBe(0)
  })

  it("pauses with P, and opens the menu with Escape", () => {
    press("KeyP")
    expect([pauses, menus]).toEqual([1, 0])
    press("Escape")
    expect([pauses, menus]).toEqual([1, 1])
  })

  it("starts over with T", () => {
    press("KeyT")
    expect(fresh).toBe(1)
    expect(restarts).toBe(0)
  })

  it("keeps its keys from the browser, but not the browser's shortcuts", () => {
    expect(press("Slash").defaultPrevented).toBe(true)
    expect(press("KeyR", { metaKey: true }).defaultPrevented).toBe(false)
    expect(restarts).toBe(0)
  })
})
