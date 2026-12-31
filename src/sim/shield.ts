import type { Box } from "./box"
import { BODY_WIDTH, type Ledge, type Player } from "./player"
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

/** How far it reaches behind him against what falls: Jeff finds room there. */
const ROOF_BEHIND = 60 * PIXEL
const ROOF_HEIGHT = 12 * PIXEL

/** What stops rocks while Jacob is a shield: it is over him, and a little behind. */
export const roofOf = (jacob: Player): Box | null => {
  if (jacob.form !== "shield") return null
  const back = jacob.x - jacob.facing * ROOF_BEHIND
  const front = jacob.x + jacob.facing * SHIELD_WIDTH
  const top = jacob.y - SHIELD_HEIGHT
  return {
    left: Math.min(back, front),
    right: Math.max(back, front),
    top,
    bottom: top + ROOF_HEIGHT,
  }
}

/** Jeff can stand on the shield, and on Jacob's head behind it. */
export const shieldTopOf = (jacob: Player): Ledge | null => {
  if (jacob.form !== "shield") return null
  const back = jacob.x - (jacob.facing * BODY_WIDTH) / 2
  const front = jacob.x + jacob.facing * SHIELD_WIDTH
  return {
    left: Math.min(back, front),
    right: Math.max(back, front),
    y: jacob.y - SHIELD_HEIGHT,
  }
}
