import type { Buttons } from "./buttons"
import { jeffForm } from "./forms"
import type { Level } from "./level"
import { isSupported, movePlayer, type Ledge, type Player } from "./player"

/** Jeff can change only where he stands, and can't move until he changes back. */
export const moveJeff = (
  level: Level,
  jeff: Player,
  buttons: Buttons,
  ledge: Ledge | null,
): Player => {
  const form = jeffForm(buttons)
  return form && jeff.isGrounded && isSupported(level, jeff, ledge)
    ? { ...jeff, speedX: 0, form, held: buttons }
    : movePlayer(level, jeff, buttons, ledge)
}
