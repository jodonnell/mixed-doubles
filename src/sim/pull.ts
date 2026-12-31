import type { Buttons } from "./buttons"
import { LATE_JUMP_STEPS, type Player } from "./player"
import { PIXEL, TILE } from "./units"

/** From how far a player can be pulled. It is more than a bridge is long. */
export const REACH = 8 * TILE

const PULL_SPEED = 14 * PIXEL

/** `Math.sqrt` gives the same result on every computer. `Math.hypot` may not. */
const distance = (a: Player, b: Player): number =>
  Math.sqrt((a.x - b.x) ** 2 + (a.y - b.y) ** 2)

const isFree = ({ isPulled, isHanging }: Player) => !isPulled && !isHanging

/** Whether Jeff grabs hold of Jacob, who glides. Either of them can want it. */
export const startsHanging = (
  jeff: Player,
  jacob: Player,
  buttons: Readonly<{ jeff: Buttons; jacob: Buttons }>,
): boolean =>
  jacob.form === "glider" &&
  isFree(jeff) &&
  distance(jeff, jacob) <= REACH &&
  ((buttons.jeff.grab && !jeff.held.grab) ||
    (buttons.jacob.grab && !jacob.held.grab))

/** Whether a player starts to pull the other one now. */
export const startsPull = (
  player: Player,
  other: Player,
  buttons: Buttons,
): boolean =>
  buttons.grab &&
  !player.held.grab &&
  player.isGrounded &&
  isFree(player) &&
  isFree(other) &&
  distance(player, other) <= REACH

export const startPulled = (player: Player): Player => ({
  ...player,
  speedX: 0,
  speedY: 0,
  isGrounded: false,
  form: null,
  isClimbing: false,
  isLaunched: false,
  isPulled: true,
})

/** One step towards the player who pulls. Walls and pits aren't in the way. */
export const movePulled = (
  player: Player,
  to: Player,
  buttons: Buttons,
): Player => {
  const left = distance(player, to)
  if (left <= PULL_SPEED) {
    return {
      ...player,
      x: to.x,
      y: to.y,
      isPulled: false,
      // Whoever is up in the air has nothing to put them down on.
      isHanging: to.form === "glider",
      // They can jump right away.
      lateJump: LATE_JUMP_STEPS,
      held: buttons,
    }
  }
  const part = PULL_SPEED / left
  return {
    ...player,
    x: player.x + Math.round((to.x - player.x) * part),
    y: player.y + Math.round((to.y - player.y) * part),
    held: buttons,
  }
}
