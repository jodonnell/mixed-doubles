import type { Box } from "./box"
import type { Buttons } from "./buttons"
import type { Level } from "./level"
import { BODY_WIDTH, movePlayer, type Ledge, type Player } from "./player"
import { PIXEL } from "./units"

const SHIELD_WIDTH = 24 * PIXEL
export const SHIELD_HEIGHT = 72 * PIXEL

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

/** Jeff can stand on the shield, and on Jacob's head behind it. */
export const stepOf = (jacob: Player): Ledge | null => {
  if (!jacob.isTransformed) return null
  const back = jacob.x - (jacob.facing * BODY_WIDTH) / 2
  const front = jacob.x + jacob.facing * SHIELD_WIDTH
  return {
    left: Math.min(back, front),
    right: Math.max(back, front),
    y: jacob.y - SHIELD_HEIGHT,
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
