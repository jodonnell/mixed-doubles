import type { Box } from "./box"
import type { Buttons } from "./buttons"
import type { Form } from "./forms"
import { isSolid, type Level, type Place } from "./level"
import { PIXEL, TILE } from "./units"

export const BODY_WIDTH = 28 * PIXEL
export const BODY_HEIGHT = 40 * PIXEL

const JUMP_SPEED = 9 * PIXEL
/** How fast a player still rises once jump is let go: a tap is a small jump. */
const SHORT_JUMP_SPEED = 3.5 * PIXEL
const GRAVITY = PIXEL / 2
const FALL_SPEED = 12 * PIXEL
/** How much faster or slower a player can run after each step. */
const SPEED_UP = 0.75 * PIXEL
const SLOW_DOWN = PIXEL
/** For how many steps after leaving the ground a player can still jump. */
export const LATE_JUMP_STEPS = 6
/** For how many steps before landing a press of jump still counts. */
const EARLY_JUMP_STEPS = 6

export type Player = Readonly<{
  /** The middle of the body. */
  x: number
  /** The feet. */
  y: number
  speedX: number
  speedY: number
  /** The way they last ran: 1 is to the right. */
  facing: 1 | -1
  isGrounded: boolean
  /** What they have turned into. */
  form: Form | null
  /** Thrown up by a spring, which letting go of jump doesn't cut short. */
  isLaunched: boolean
  /** On Jeff's ladder. */
  isClimbing: boolean
  /** Below Jacob's glider. */
  isHanging: boolean
  /** On the way to the other player, who grabbed them. */
  isPulled: boolean
  /** How many more steps a jump can start without ground. */
  lateJump: number
  /** How many more steps a press of jump counts. */
  earlyJump: number
  /** The buttons of the step before, to tell a press from a hold. */
  held: Buttons
}>

export const createPlayer = (start: Place, held: Buttons): Player => ({
  ...start,
  speedX: 0,
  speedY: 0,
  facing: 1,
  isGrounded: true,
  form: null,
  isLaunched: false,
  isClimbing: false,
  isHanging: false,
  isPulled: false,
  lateJump: LATE_JUMP_STEPS,
  earlyJump: 0,
  held,
})

export const bodyOf = ({ x, y }: Player): Box => ({
  left: x - BODY_WIDTH / 2,
  right: x + BODY_WIDTH / 2,
  top: y - BODY_HEIGHT,
  bottom: y,
})

/** Something to stand on that isn't in the way from below or from the side. */
export type Ledge = Readonly<{ left: number; right: number; y: number }>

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

/** Whether there is something right under a player's feet. */
export const isSupported = (
  level: Level,
  player: Player,
  ledge: Ledge | null,
): boolean => {
  const { left, right, bottom } = bodyOf(player)
  const isOnLedge =
    ledge?.y === bottom && right > ledge.left && left < ledge.right
  return (
    isOnLedge ||
    tilesFrom(left, right).some((column) =>
      isSolid(level, column, Math.floor(bottom / TILE)),
    )
  )
}

/** Moves up or down, up to the first ceiling, floor or ledge. */
export const moveY = (
  level: Level,
  player: Player,
  speedY: number,
  ledge: Ledge | null,
): Player => {
  const y = player.y + speedY
  const row =
    speedY > 0 ? Math.ceil(y / TILE) - 1 : Math.floor((y - BODY_HEIGHT) / TILE)
  const left = player.x - BODY_WIDTH / 2
  const right = player.x + BODY_WIDTH / 2
  const isBlocked = tilesFrom(left, right).some((column) =>
    isSolid(level, column, row),
  )
  const land = (floor: number): Player => ({
    ...player,
    y: floor,
    speedY: 0,
    isGrounded: true,
  })
  const isOnLedge =
    ledge !== null &&
    player.y <= ledge.y &&
    y >= ledge.y &&
    right > ledge.left &&
    left < ledge.right
  if (isOnLedge) return land(ledge.y)
  if (!isBlocked) return { ...player, y, speedY, isGrounded: false }
  if (speedY > 0) return land(row * TILE)
  return {
    ...player,
    y: (row + 1) * TILE + BODY_HEIGHT,
    speedY: 0,
    isGrounded: false,
  }
}

const facingFor = (by: number, before: 1 | -1): 1 | -1 =>
  by === 0 ? before : by > 0 ? 1 : -1

/** How a player gets about in a form. */
export type Gait = Readonly<{
  speed: number
  canJump: boolean
  /** How much faster they get in a step. */
  speedUp?: number
  fallSpeed?: number
}>

const RUNNING: Gait = { speed: 4 * PIXEL, canJump: true }

/** The next speed on the way to the wanted one. Turning around goes at once through zero. */
const nextSpeed = (speed: number, wanted: number, speedUp: number): number => {
  const from = speed * wanted < 0 ? 0 : speed
  const isFaster = Math.abs(wanted) > Math.abs(from)
  const change = isFaster ? speedUp : SLOW_DOWN
  return from < wanted
    ? Math.min(wanted, from + change)
    : Math.max(wanted, from - change)
}

const nextSpeedY = (
  player: Player,
  isJumping: boolean,
  isHeld: boolean,
  fallSpeed: number,
): number => {
  if (isJumping) return -JUMP_SPEED
  const speedY = Math.min(fallSpeed, player.speedY + GRAVITY)
  return isHeld ? speedY : Math.max(-SHORT_JUMP_SPEED, speedY)
}

/** Carried along by what they stand on, unless a wall is in the way. */
export const carry = (level: Level, player: Player, by: number): Player => ({
  ...player,
  x: moveX(level, player, by),
})

/** One step of running, jumping and falling. */
export const movePlayer = (
  level: Level,
  player: Player,
  buttons: Buttons,
  ledge: Ledge | null,
  {
    speed,
    canJump,
    speedUp = SPEED_UP,
    fallSpeed = FALL_SPEED,
  }: Gait = RUNNING,
): Player => {
  const lateJump = player.isGrounded
    ? LATE_JUMP_STEPS
    : Math.max(0, player.lateJump - 1)
  const earlyJump =
    buttons.jump && !player.held.jump
      ? EARLY_JUMP_STEPS
      : Math.max(0, player.earlyJump - 1)
  const isJumping = canJump && lateJump > 0 && earlyJump > 0
  const wanted = (Number(buttons.right) - Number(buttons.left)) * speed
  const speedX = nextSpeed(player.speedX, wanted, speedUp)
  const x = moveX(level, player, speedX)
  return moveY(
    level,
    {
      ...player,
      x,
      // Whoever runs into a wall has stopped.
      speedX: x === player.x + speedX ? speedX : 0,
      facing: facingFor(wanted, player.facing),
      form: null,
      isLaunched: player.isLaunched && player.speedY < 0,
      isClimbing: false,
      lateJump: isJumping ? 0 : lateJump,
      earlyJump: isJumping ? 0 : earlyJump,
      held: buttons,
    },
    nextSpeedY(player, isJumping, buttons.jump || player.isLaunched, fallSpeed),
    ledge,
  )
}
