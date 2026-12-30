import type { Box } from "./box"
import type { Buttons } from "./buttons"
import type { Level } from "./level"
import { movePlayer, type Ledge, type Player } from "./player"
import { PIXEL } from "./units"

const SHIELD_WIDTH = 24 * PIXEL
const SHIELD_HEIGHT = 72 * PIXEL

/** Faster than the view, so that he can get through behind it. */
const SHIELDED = { speed: 2 * PIXEL, canJump: false }

/** What stops shots while Jacob is a shield: it is in front of him. */
export const shieldOf = (jacob: Player): Box | null => {
  if (!jacob.isTransformed) return null
  const edge = jacob.x + jacob.facing * SHIELD_WIDTH
  return {
    left: Math.min(jacob.x, edge),
    right: Math.max(jacob.x, edge),
    top: jacob.y - SHIELD_HEIGHT,
    bottom: jacob.y,
  }
}

/** With the shield up, Jacob walks slowly and keeps facing the same way. */
export const moveJacob = (
  level: Level,
  jacob: Player,
  buttons: Buttons,
  ledge: Ledge | null,
): Player =>
  buttons.transform
    ? {
        ...movePlayer(level, jacob, buttons, ledge, SHIELDED),
        facing: jacob.facing,
        isTransformed: true,
      }
    : movePlayer(level, jacob, buttons, ledge)
