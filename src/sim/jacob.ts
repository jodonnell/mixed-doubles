import { ballTopOf, ROLLING } from "./ball"
import { bridgeOf } from "./bridge"
import type { Buttons } from "./buttons"
import { jacobForm } from "./forms"
import { GLIDING } from "./glider"
import { climb, ladderTopOf } from "./ladder"
import type { Level } from "./level"
import { movePlayer, type Ledge, type Player } from "./player"
import { shieldTopOf, SHIELDED } from "./shield"
import { isLaunchedBy, launch } from "./spring"

/** What Jeff can stand on while Jacob is a shield or a ball. */
export const topOf = (jacob: Player): Ledge | null =>
  shieldTopOf(jacob) ?? ballTopOf(jacob)

/** Jacob can change anywhere, and moves in each form in its own way. */
export const moveJacob = (
  level: Level,
  jacob: Player,
  buttons: Buttons,
  jeff: Player,
): Player => {
  const ledge = bridgeOf(jeff) ?? ladderTopOf(jeff)
  const form = jacobForm(buttons)
  const climbed = form === "ball" ? null : climb(level, jacob, buttons, jeff)
  if (climbed) return climbed
  switch (form) {
    case "shield":
      // He keeps facing the same way.
      return {
        ...movePlayer(level, jacob, buttons, ledge, SHIELDED),
        facing: jacob.facing,
        form,
      }
    case "ball":
      return { ...movePlayer(level, jacob, buttons, ledge, ROLLING), form }
    case "glider": {
      const isUp = !jacob.isGrounded
      const moved = movePlayer(
        level,
        jacob,
        buttons,
        ledge,
        isUp ? GLIDING : undefined,
      )
      if (isLaunchedBy(jeff, moved)) return launch(moved)
      return { ...moved, form: moved.isGrounded ? null : form }
    }
    default: {
      const moved = movePlayer(level, jacob, buttons, ledge)
      return isLaunchedBy(jeff, moved) ? launch(moved) : moved
    }
  }
}
