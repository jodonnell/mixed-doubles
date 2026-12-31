import { overlaps, type Box } from "./box"
import { bodyOf, type Player } from "./player"
import { PIXEL } from "./units"

const SPRING_WIDTH = 40 * PIXEL
const SPRING_HEIGHT = 18 * PIXEL
/** Up a wall of six tiles and a little more. */
const LAUNCH_SPEED = 18.5 * PIXEL

/** What throws Jacob up while Jeff is a spring. */
const springOf = (jeff: Player): Box | null =>
  jeff.form === "spring"
    ? {
        left: jeff.x - SPRING_WIDTH / 2,
        right: jeff.x + SPRING_WIDTH / 2,
        top: jeff.y - SPRING_HEIGHT,
        bottom: jeff.y,
      }
    : null

export const isLaunchedBy = (jeff: Player, jacob: Player): boolean => {
  const spring = springOf(jeff)
  return spring !== null && jacob.speedY >= 0 && overlaps(bodyOf(jacob), spring)
}

export const launch = (jacob: Player): Player => ({
  ...jacob,
  speedY: -LAUNCH_SPEED,
  isGrounded: false,
  isLaunched: true,
  lateJump: 0,
  earlyJump: 0,
})
