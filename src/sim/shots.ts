import type { Box } from "./box"
import { isSolid, type Level, type Place } from "./level"
import { STEPS_PER_SECOND } from "./pace"
import { PIXEL, TILE } from "./units"

/** It is as wide as it is high. */
const SHOT_SIZE = 40 * PIXEL
/** Too high to jump over in a tunnel of two tiles, and it passes over a bridge. */
const HEIGHT_ABOVE_FLOOR = 40 * PIXEL
export const SHOT_SPEED = 5 * PIXEL
const STEPS_BETWEEN = 1.25 * STEPS_PER_SECOND

/** The middle of a shot. */
export type Shot = Place

export const boxOfShot = ({ x, y }: Shot): Box => ({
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
    .map(({ x, y }) => ({ x: x - SHOT_SPEED, y }))
    .filter(
      ({ x, y }) =>
        x + SHOT_SIZE / 2 > view.left &&
        !isSolid(
          level,
          Math.floor((x - SHOT_SIZE / 2) / TILE),
          Math.floor(y / TILE),
        ),
    )
  if (step % STEPS_BETWEEN !== 0) return moved
  const fired = level.cannons
    .filter(({ x }) => x > view.left && x < view.right)
    .map(({ x, y }) => ({ x, y: y - HEIGHT_ABOVE_FLOOR }))
  return [...moved, ...fired]
}
