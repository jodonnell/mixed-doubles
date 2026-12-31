import { overlaps, type Box } from "./box"
import { isSolid, type Level, type Place } from "./level"
import { STEPS_PER_SECOND } from "./pace"
import { PIXEL, TILE } from "./units"

/** It is as wide as it is high, and hangs in the middle of its tile. */
const ROCK_SIZE = 40 * PIXEL
/** How long it takes until the next one falls from the same place. */
export const ROCK_STEPS = 3 * STEPS_PER_SECOND
/** For how long it shakes before it falls. */
const SHAKE_STEPS = 0.9 * STEPS_PER_SECOND
/** Neighbours fall one after the other. */
const STEPS_APART = 67
const GRAVITY = PIXEL / 4
/** Slower than players fall, for it to be seen coming. */
const FALL_SPEED = 8 * PIXEL

/** The middle of a rock that falls. */
export type Rock = Readonly<{ x: number; y: number; speedY: number }>

export const boxOfRock = ({ x, y }: Place): Box => ({
  left: x - ROCK_SIZE / 2,
  right: x + ROCK_SIZE / 2,
  top: y - ROCK_SIZE / 2,
  bottom: y + ROCK_SIZE / 2,
})

/** How many steps ago the last rock fell from a place. */
export const sinceFall = ({ x }: Place, step: number): number =>
  (step + Math.floor(x / TILE) * STEPS_APART) % ROCK_STEPS

/** How much the rock at a place shakes: from 0, not at all, to 1, as it falls. */
export const shakingOf = (spot: Place, step: number): number =>
  Math.max(0, 1 - (ROCK_STEPS - sinceFall(spot, step)) / SHAKE_STEPS)

/** Moves the rocks on, up to what they break on, and lets go of those that are due. */
export const moveRocks = (
  level: Level,
  rocks: readonly Rock[],
  step: number,
  view: Readonly<{ left: number; right: number }>,
  roofs: readonly Box[],
): readonly Rock[] => {
  const moved = rocks
    .map(({ x, y, speedY }) => {
      const faster = Math.min(FALL_SPEED, speedY + GRAVITY)
      return { x, y: y + faster, speedY: faster }
    })
    .filter((rock) => {
      const box = boxOfRock(rock)
      return (
        box.top < level.rows.length * TILE &&
        !isSolid(
          level,
          Math.floor(rock.x / TILE),
          Math.floor(box.bottom / TILE),
        ) &&
        !roofs.some((roof) => overlaps(box, roof))
      )
    })
  const fallen = level.rocks
    .filter(
      (spot) =>
        spot.x > view.left &&
        spot.x < view.right &&
        sinceFall(spot, step) === 0,
    )
    .map(({ x, y }) => ({ x, y: y - TILE / 2, speedY: 0 }))
  return [...moved, ...fallen]
}
