import type { Buttons } from "./buttons"
import { BODY_HEIGHT, LATE_JUMP_STEPS, type Gait, type Player } from "./player"
import { PIXEL } from "./units"

/** Not enough to get over a wide pit from the ground: it needs some height. */
export const GLIDING: Gait = {
  speed: 4 * PIXEL,
  canJump: true,
  fallSpeed: 3 * PIXEL,
}

/**
 * Jeff hangs on below Jacob, wherever he glides, and goes through whatever is in the
 * way. When it ends he is where Jacob is, so never inside a wall. Jump lets go early.
 */
export const moveHanging = (
  jeff: Player,
  jacob: Player,
  buttons: Buttons,
): Player => {
  const isJumping = buttons.jump && !jeff.held.jump
  const isOver = jacob.form !== "glider" || isJumping
  return {
    ...jeff,
    x: jacob.x,
    y: isOver ? jacob.y : jacob.y + BODY_HEIGHT,
    speedX: isOver ? jacob.speedX : 0,
    speedY: 0,
    facing: jacob.facing,
    isHanging: !isOver,
    isGrounded: isOver && jacob.isGrounded,
    // From the glider, a jump starts in the air.
    lateJump: LATE_JUMP_STEPS,
    earlyJump: isJumping ? LATE_JUMP_STEPS : 0,
    held: buttons,
  }
}
