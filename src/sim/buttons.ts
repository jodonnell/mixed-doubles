/** The buttons that a player holds during a step. It is all that a player can do. */
export type Buttons = Readonly<{
  left: boolean
  right: boolean
  jump: boolean
  /** While one of these is held, the player keeps the form that it is for. */
  x: boolean
  y: boolean
  b: boolean
  /** Pulls the other player over. */
  grab: boolean
}>

export const NO_BUTTONS: Buttons = {
  left: false,
  right: false,
  jump: false,
  x: false,
  y: false,
  b: false,
  grab: false,
}
