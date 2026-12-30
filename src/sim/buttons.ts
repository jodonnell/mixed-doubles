/** The buttons that a player holds during a step. It is all that a player can do. */
export type Buttons = Readonly<{
  left: boolean
  right: boolean
  jump: boolean
  /** While it is held, the player keeps their other form. */
  transform: boolean
}>

export const NO_BUTTONS: Buttons = {
  left: false,
  right: false,
  jump: false,
  transform: false,
}
