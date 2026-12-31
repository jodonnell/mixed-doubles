import { overlaps, type Box } from "./box"
import type { Buttons } from "./buttons"
import type { Level } from "./level"
import { BODY_WIDTH, bodyOf, moveY, type Ledge, type Player } from "./player"
import { PIXEL, TILE } from "./units"

/** A wall of five tiles, with a little to spare. */
export const LADDER_HEIGHT = 5 * TILE + 4 * PIXEL
const CLIMB_SPEED = 4 * PIXEL
const SHIELDED_CLIMB_SPEED = 1.5 * PIXEL

/** Where Jacob can climb while Jeff is a ladder. */
const ladderOf = (jeff: Player): Box | null =>
  jeff.form === "ladder"
    ? {
        left: jeff.x - BODY_WIDTH / 2,
        right: jeff.x + BODY_WIDTH / 2,
        top: jeff.y - LADDER_HEIGHT,
        bottom: jeff.y,
      }
    : null

export const ladderTopOf = (jeff: Player): Ledge | null => {
  const ladder = ladderOf(jeff)
  return ladder && { left: ladder.left, right: ladder.right, y: ladder.top }
}

/**
 * One step on the ladder, or nothing if Jacob isn't on it. He goes up while jump is
 * held. Else he stays, and running makes him let go. With his shield up it is slower.
 */
export const climb = (
  level: Level,
  jacob: Player,
  buttons: Buttons,
  jeff: Player,
): Player | null => {
  const ladder = ladderOf(jeff)
  const isRunning = buttons.left || buttons.right
  const isStaying = jacob.isClimbing && (buttons.x || !isRunning)
  if (!ladder || jacob.y <= ladder.top || !overlaps(bodyOf(jacob), ladder)) {
    return null
  }
  if (!buttons.jump && !isStaying) return null
  const speed = buttons.x ? SHIELDED_CLIMB_SPEED : CLIMB_SPEED
  const by = buttons.jump ? speed : 0
  const up = Math.min(by, jacob.y - ladder.top)
  const moved = up > 0 ? moveY(level, jacob, -up, null) : jacob
  const isUp = moved.y === ladder.top
  return {
    ...moved,
    speedX: 0,
    speedY: 0,
    form: buttons.x ? "shield" : null,
    isGrounded: isUp,
    isClimbing: !isUp,
    isLaunched: false,
    lateJump: 0,
    earlyJump: 0,
    held: buttons,
  }
}
