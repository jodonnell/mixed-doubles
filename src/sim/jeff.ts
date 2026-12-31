import type { Buttons } from "./buttons"
import { jeffForm } from "./forms"
import type { Level } from "./level"
import { climbVine } from "./vine"
import { isSupported, movePlayer, type Ledge, type Player } from "./player"

/** Jeff can change only where he stands, and can't move until he changes back. */
export const moveJeff = (
  level: Level,
  jeff: Player,
  buttons: Buttons,
  ledge: Ledge | null,
): Player => {
  const form = jeffForm(buttons)
  if (form && jeff.isGrounded && isSupported(level, jeff, ledge)) {
    return { ...jeff, speedX: 0, form, held: buttons }
  }
  return (
    climbVine(level, jeff, buttons) ?? movePlayer(level, jeff, buttons, ledge)
  )
}
