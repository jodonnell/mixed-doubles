import type { Buttons } from "./buttons"

/** Jeff turns into something that holds still, and Jacob into something that moves. */
const JEFF = { x: "ladder", y: "bridge", b: "spring" } as const
const JACOB = { x: "shield", y: "glider", b: "ball" } as const

type JeffForm = (typeof JEFF)[keyof typeof JEFF]
type JacobForm = (typeof JACOB)[keyof typeof JACOB]
export type Form = JeffForm | JacobForm

const heldOf = ({ x, y, b }: Buttons) => (x ? "x" : y ? "y" : b ? "b" : null)

/** What the held buttons turn Jeff into. */
export const jeffForm = (buttons: Buttons): JeffForm | null => {
  const held = heldOf(buttons)
  return held && JEFF[held]
}

export const jacobForm = (buttons: Buttons): JacobForm | null => {
  const held = heldOf(buttons)
  return held && JACOB[held]
}
