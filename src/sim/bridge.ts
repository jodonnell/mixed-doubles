import { BODY_WIDTH, type Ledge, type Player } from "./player"
import { TILE } from "./units"

/** It spans a pit of five tiles, even if Jeff isn't right at the edge. */
const BRIDGE_LENGTH = 6.5 * TILE

/** What Jacob can walk on while Jeff is a bridge. It starts under Jeff's own feet. */
export const bridgeOf = (jeff: Player): Ledge | null => {
  if (jeff.form !== "bridge") return null
  const back = jeff.x - (jeff.facing * BODY_WIDTH) / 2
  const front = back + jeff.facing * BRIDGE_LENGTH
  return {
    left: Math.min(back, front),
    right: Math.max(back, front),
    y: jeff.y,
  }
}
