import type { Box } from "./box"
import { isSolid, type Level, type Place } from "./level"
import { STEPS_PER_SECOND } from "./pace"
import { PIXEL, TILE } from "./units"

/** It is as wide as it is high. */
const SHOT_SIZE = 40 * PIXEL
/** Too high to jump over in a tunnel of two tiles, and it passes over a bridge. */
export const HEIGHT_ABOVE_FLOOR = 40 * PIXEL
export const SHOT_SPEED = 5 * PIXEL
const STEPS_BETWEEN = 1.25 * STEPS_PER_SECOND

/** The middle of a shot. Cannons fire to the left, and the Colossus throws to the right. */
export type Shot = Place & Readonly<{ speedX: number }>

export const boxOfShot = ({ x, y }: Place): Box => ({
  left: x - SHOT_SIZE / 2,
  right: x + SHOT_SIZE / 2,
  top: y - SHOT_SIZE / 2,
  bottom: y + SHOT_SIZE / 2,
})

/** Moves the shots on, and fires the cannons that are in view when it is time. */
export const moveShots = (
  level: Level,
  shots: readonly Shot[],
  step: number,
  view: Readonly<{ left: number; right: number }>,
): readonly Shot[] => {
  const moved = shots
    .map((shot) => ({ ...shot, x: shot.x + shot.speedX }))
    .filter(
      ({ x, y, speedX }) =>
        x + SHOT_SIZE / 2 > view.left &&
        x - SHOT_SIZE / 2 < view.right &&
        !isSolid(
          level,
          Math.floor((x + (Math.sign(speedX) * SHOT_SIZE) / 2) / TILE),
          Math.floor(y / TILE),
        ),
    )
  if (step % STEPS_BETWEEN !== 0) return moved
  const fired = level.cannons
    .filter(({ x }) => x > view.left && x < view.right)
    .map(({ x, y }) => ({
      x,
      y: y - HEIGHT_ABOVE_FLOOR,
      speedX: -SHOT_SPEED,
    }))
  return [...moved, ...fired]
}
