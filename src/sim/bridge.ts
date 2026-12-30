import type { Buttons } from "./buttons"
import type { Level } from "./level"
import {
  BODY_WIDTH,
  isSupported,
  movePlayer,
  type Ledge,
  type Player,
} from "./player"
import { TILE } from "./units"

/** It spans a pit of five tiles, even if Jeff isn't right at the edge. */
const BRIDGE_LENGTH = 6.5 * TILE

/** What Jacob can walk on while Jeff is a bridge. It starts under Jeff's own feet. */
export const bridgeOf = (jeff: Player): Ledge | null => {
  if (!jeff.isTransformed) return null
  const back = jeff.x - (jeff.facing * BODY_WIDTH) / 2
  const front = back + jeff.facing * BRIDGE_LENGTH
  return {
    left: Math.min(back, front),
    right: Math.max(back, front),
    y: jeff.y,
  }
}

/** Jeff can turn into a bridge only where he stands, and can't move while he is one. */
export const moveJeff = (
  level: Level,
  jeff: Player,
  buttons: Buttons,
  ledge: Ledge | null,
): Player =>
  buttons.transform && jeff.isGrounded && isSupported(level, jeff, ledge)
    ? { ...jeff, speedX: 0, isTransformed: true, held: buttons }
    : movePlayer(level, jeff, buttons, ledge)
