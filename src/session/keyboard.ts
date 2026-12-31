import type { Buttons } from "@/src/sim/buttons"
import type { Both } from "@/src/sim/world"

export type Keyboard = Readonly<{
  /** The buttons that are held, or were pressed since it was last read. */
  read: () => Both<Buttons>
  stop: () => void
}>

type Keys = Readonly<Record<keyof Buttons, string>>

/** By where the keys are, so that they are together on every layout. */
const KEYS: Both<Keys> = {
  jeff: {
    left: "KeyA",
    right: "KeyD",
    jump: "KeyW",
    x: "KeyQ",
    y: "KeyS",
    b: "KeyF",
    grab: "KeyE",
  },
  jacob: {
    left: "ArrowLeft",
    right: "ArrowRight",
    jump: "ArrowUp",
    x: "ArrowDown",
    y: "Comma",
    b: "Period",
    grab: "Slash",
  },
}
const RESTART = "KeyR"
const START_OVER = "KeyT"
const MUTE = "KeyM"
const PAUSE = "KeyP"
const MENU = "Escape"
const OWN_KEYS = new Set([
  ...Object.values(KEYS.jeff),
  ...Object.values(KEYS.jacob),
  RESTART,
  START_OVER,
  MUTE,
  PAUSE,
  MENU,
])

/** Both players on one keyboard. */
export const createKeyboard = ({
  onRestart,
  onStartOver,
  onMute,
  onPause,
  onMenu,
}: Readonly<{
  onRestart: () => void
  onStartOver: () => void
  onMute: () => void
  onPause: () => void
  onMenu: () => void
}>): Keyboard => {
  const held = new Set<string>()
  /** Kept until it is read, as a key can be let go within a step. */
  const pressed = new Set<string>()

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.metaKey || event.ctrlKey || event.altKey) return
    if (!OWN_KEYS.has(event.code)) return
    // Someone is typing a room's code.
    if ((event.target as Element | null)?.tagName === "INPUT") return
    // The arrows would scroll the page, and the slash opens a search in Firefox.
    event.preventDefault()
    if (event.repeat) return
    if (event.code === RESTART) onRestart()
    if (event.code === START_OVER) onStartOver()
    if (event.code === MUTE) onMute()
    if (event.code === PAUSE) onPause()
    if (event.code === MENU) onMenu()
    held.add(event.code)
    pressed.add(event.code)
  }
  const onKeyUp = (event: KeyboardEvent) => held.delete(event.code)
  // Keys that are let go elsewhere aren't reported.
  const onBlur = () => {
    held.clear()
    pressed.clear()
  }

  window.addEventListener("keydown", onKeyDown)
  window.addEventListener("keyup", onKeyUp)
  window.addEventListener("blur", onBlur)

  const isDown = (code: string) => held.has(code) || pressed.has(code)
  const readKeys = (keys: Keys): Buttons => ({
    left: isDown(keys.left),
    right: isDown(keys.right),
    jump: isDown(keys.jump),
    x: isDown(keys.x),
    y: isDown(keys.y),
    b: isDown(keys.b),
    grab: isDown(keys.grab),
  })

  return {
    read() {
      const buttons = {
        jeff: readKeys(KEYS.jeff),
        jacob: readKeys(KEYS.jacob),
      }
      pressed.clear()
      return buttons
    },
    stop() {
      window.removeEventListener("keydown", onKeyDown)
      window.removeEventListener("keyup", onKeyUp)
      window.removeEventListener("blur", onBlur)
    },
  }
}
