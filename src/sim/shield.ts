import type { Box } from "./box"
import { type Ledge, type Player } from "./player"
import { PIXEL } from "./units"

const SHIELD_WIDTH = 24 * PIXEL
export const SHIELD_HEIGHT = 72 * PIXEL

/** Faster than the view, so that he can get through behind it. */
export const SHIELDED = { speed: 2 * PIXEL, canJump: false }

/** What stops shots while Jacob is a shield: it is in front of him. */
export const shieldOf = (jacob: Player): Box | null => {
  if (jacob.form !== "shield") return null
  const edge = jacob.x + jacob.facing * SHIELD_WIDTH
  return {
    left: Math.min(jacob.x, edge),
    right: Math.max(jacob.x, edge),
    top: jacob.y - SHIELD_HEIGHT,
    bottom: jacob.y,
  }
}

/** How far its roof reaches behind him: Jeff finds room there. */
export const ROOF_BEHIND = 60 * PIXEL
const ROOF_HEIGHT = 12 * PIXEL

/** Jeff can stand on the roof of the shield. */
export const shieldTopOf = (jacob: Player): Ledge | null => {
  if (jacob.form !== "shield") return null
  const back = jacob.x - jacob.facing * ROOF_BEHIND
  const front = jacob.x + jacob.facing * SHIELD_WIDTH
  return {
    left: Math.min(back, front),
    right: Math.max(back, front),
    y: jacob.y - SHIELD_HEIGHT,
  }
}

/** The roof stops rocks. */
export const roofOf = (jacob: Player): Box | null => {
  const ledge = shieldTopOf(jacob)
  return (
    ledge && {
      left: ledge.left,
      right: ledge.right,
      top: ledge.y,
      bottom: ledge.y + ROOF_HEIGHT,
    }
  )
}
