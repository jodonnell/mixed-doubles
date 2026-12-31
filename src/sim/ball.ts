import type { Box } from "./box"
import { BODY_WIDTH, type Gait, type Ledge, type Player } from "./player"
import { PIXEL } from "./units"

export const BALL_SIZE = 56 * PIXEL

/** Slow to start, and faster than anybody runs. */
export const ROLLING: Gait = {
  speed: 7 * PIXEL,
  canJump: false,
  speedUp: PIXEL / 16,
}
/** It takes a run-up of some tiles. */
const SMASH_SPEED = 6 * PIXEL

/** Jeff can ride on top. */
export const ballTopOf = (jacob: Player): Ledge | null =>
  jacob.form === "ball"
    ? {
        left: jacob.x - BODY_WIDTH / 2,
        right: jacob.x + BODY_WIDTH / 2,
        y: jacob.y - BALL_SIZE,
      }
    : null

/** Where the ball breaks things in the next step, if it is fast enough. */
export const smashingOf = ({ x, y, speedX, form }: Player): Box | null => {
  if (form !== "ball" || Math.abs(speedX) < SMASH_SPEED) return null
  const reach = BODY_WIDTH / 2 + ROLLING.speed
  return {
    left: speedX < 0 ? x - reach : x,
    right: speedX > 0 ? x + reach : x,
    top: y - BALL_SIZE,
    bottom: y,
  }
}
