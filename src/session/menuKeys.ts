/** What a player can do in a menu. */
export type Move = "up" | "down" | "left" | "right" | "press" | "back"

const KEYS: Readonly<Record<string, Move>> = {
  ArrowUp: "up",
  ArrowDown: "down",
  ArrowLeft: "left",
  ArrowRight: "right",
  KeyW: "up",
  KeyS: "down",
  KeyA: "left",
  KeyD: "right",
  Enter: "press",
  NumpadEnter: "press",
  Space: "press",
  Escape: "back",
}

export const moveOfKey = (code: string): Move | null => KEYS[code] ?? null

/** By their places in the standard layout. The stick does the same as the cross. */
const BUTTONS: Readonly<Record<Move, readonly number[]>> = {
  up: [12],
  down: [13],
  left: [14],
  right: [15],
  press: [0, 9],
  back: [1, 8],
}
const MOVES = Object.keys(BUTTONS) as Move[]
const STICK_MOVES = 0.6
/** How long a direction is held until it counts again, and from then on. */
const FIRST_WAIT = 0.4
const NEXT_WAIT = 0.13

const isDown = (pad: Gamepad, move: Move): boolean => {
  const [x = 0, y = 0] = pad.axes
  // Only the way that it is pushed the most
  const isAcross = Math.abs(x) > Math.abs(y)
  const isPushed =
    (move === "left" && isAcross && x < -STICK_MOVES) ||
    (move === "right" && isAcross && x > STICK_MOVES) ||
    (move === "up" && !isAcross && y < -STICK_MOVES) ||
    (move === "down" && !isAcross && y > STICK_MOVES)
  return isPushed || BUTTONS[move].some((place) => pad.buttons[place]?.pressed)
}

/**
 * What any of the gamepads does in a menu. It has to be read in every frame, also without a
 * menu, so that a button which is still held when the menu opens doesn't count.
 */
export const createPadMoves = () => {
  /** For how many seconds each is held, and when it counts next. */
  const held = new Map<Move, { since: number; next: number }>()
  return (gamepads: readonly (Gamepad | null)[], delta: number): Move[] => {
    const pads = gamepads.filter((each) => each !== null)
    return MOVES.filter((move) => {
      if (!pads.some((pad) => isDown(pad, move))) {
        held.delete(move)
        return false
      }
      const before = held.get(move)
      if (!before) {
        held.set(move, { since: 0, next: FIRST_WAIT })
        return true
      }
      before.since += delta
      if (move === "press" || move === "back" || before.since < before.next) {
        return false
      }
      before.next = before.since + NEXT_WAIT
      return true
    })
  }
}
