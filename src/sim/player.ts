import type { Buttons } from "./buttons"
import { isSolid, type Level, type Place } from "./level"
import { PIXEL, TILE } from "./units"

export const BODY_WIDTH = 28 * PIXEL
export const BODY_HEIGHT = 40 * PIXEL

const RUN_SPEED = 4 * PIXEL
const JUMP_SPEED = 9 * PIXEL
const GRAVITY = PIXEL / 2
const FALL_SPEED = 12 * PIXEL
/** For how many steps after leaving the ground a player can still jump. */
const LATE_JUMP_STEPS = 6
/** For how many steps before landing a press of jump still counts. */
const EARLY_JUMP_STEPS = 6

export type Player = Readonly<{
  /** The middle of the body. */
  x: number
  /** The feet. */
  y: number
  speedY: number
  isGrounded: boolean
  /** How many more steps a jump can start without ground. */
  lateJump: number
  /** How many more steps a press of jump counts. */
  earlyJump: number
  /** The buttons of the step before, to tell a press from a hold. */
  held: Buttons
}>

export const createPlayer = (start: Place, held: Buttons): Player => ({
  ...start,
  speedY: 0,
  isGrounded: true,
  lateJump: LATE_JUMP_STEPS,
  earlyJump: 0,
  held,
})

/** The tiles that a stretch touches. Touching only a tile's edge doesn't count. */
const tilesFrom = (from: number, to: number): number[] => {
  const first = Math.floor(from / TILE)
  const last = Math.ceil(to / TILE) - 1
  return Array.from({ length: last - first + 1 }, (_, i) => first + i)
}

/** Moves sideways, up to the first wall. A step is shorter than a tile. */
const moveX = (level: Level, player: Player, by: number): number => {
  if (by === 0) return player.x
  const half = BODY_WIDTH / 2
  const side = Math.sign(by) * half
  const x = player.x + by
  const column =
    by > 0 ? Math.ceil((x + half) / TILE) - 1 : Math.floor((x - half) / TILE)
  const isBlocked = tilesFrom(player.y - BODY_HEIGHT, player.y).some((row) =>
    isSolid(level, column, row),
  )
  if (!isBlocked) return x
  return (by > 0 ? column : column + 1) * TILE - side
}

/** Moves up or down, up to the first ceiling or floor. */
const moveY = (level: Level, player: Player, speedY: number): Player => {
  const y = player.y + speedY
  const row =
    speedY > 0 ? Math.ceil(y / TILE) - 1 : Math.floor((y - BODY_HEIGHT) / TILE)
  const half = BODY_WIDTH / 2
  const isBlocked = tilesFrom(player.x - half, player.x + half).some((column) =>
    isSolid(level, column, row),
  )
  if (!isBlocked) return { ...player, y, speedY, isGrounded: false }
  return speedY > 0
    ? { ...player, y: row * TILE, speedY: 0, isGrounded: true }
    : {
        ...player,
        y: (row + 1) * TILE + BODY_HEIGHT,
        speedY: 0,
        isGrounded: false,
      }
}

/** One step of running, jumping and falling. */
export const movePlayer = (
  level: Level,
  player: Player,
  buttons: Buttons,
): Player => {
  const lateJump = player.isGrounded
    ? LATE_JUMP_STEPS
    : Math.max(0, player.lateJump - 1)
  const earlyJump =
    buttons.jump && !player.held.jump
      ? EARLY_JUMP_STEPS
      : Math.max(0, player.earlyJump - 1)
  const isJumping = lateJump > 0 && earlyJump > 0
  const speedY = isJumping
    ? -JUMP_SPEED
    : Math.min(FALL_SPEED, player.speedY + GRAVITY)
  const by = (Number(buttons.right) - Number(buttons.left)) * RUN_SPEED
  return moveY(
    level,
    {
      ...player,
      x: moveX(level, player, by),
      lateJump: isJumping ? 0 : lateJump,
      earlyJump: isJumping ? 0 : earlyJump,
      held: buttons,
    },
    speedY,
  )
}
