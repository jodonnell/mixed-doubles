import { overlaps, type Box } from "./box"
import type { Buttons } from "./buttons"
import type { Level, Vine } from "./level"
import { bodyOf, movePlayer, moveY, type Player } from "./player"
import { PIXEL } from "./units"

const VINE_WIDTH = 20 * PIXEL
const CLIMB_SPEED = 3 * PIXEL

const boxOfVine = ({ x, top, bottom }: Vine): Box => ({
  left: x - VINE_WIDTH / 2,
  right: x + VINE_WIDTH / 2,
  top,
  bottom,
})

/**
 * One step on a vine, or nothing if Jeff isn't on one. He gets hold of it with jump, once
 * he isn't on his way up, and goes up it while jump is held. A press to a side is a hop off it.
 * It wouldn't hold Jacob, in his armour.
 */
export const climbVine = (
  level: Level,
  jeff: Player,
  buttons: Buttons,
): Player | null => {
  if (!jeff.isClimbing && (!buttons.jump || jeff.speedY < 0)) return null
  // From the ground it is a jump first.
  if (jeff.isGrounded) return null
  // Not the one that he has just left, or passed.
  const isBehind = ({ x }: Vine) => (x - jeff.x) * jeff.speedX < 0
  const vine = level.vines.find(
    (each) => overlaps(bodyOf(jeff), boxOfVine(each)) && !isBehind(each),
  )
  if (!vine) return null
  const isHop =
    (buttons.left && !jeff.held.left) || (buttons.right && !jeff.held.right)
  if (jeff.isClimbing && isHop) {
    // As if from the ground
    const ready = { ...jeff, lateJump: 2, earlyJump: 2 }
    return movePlayer(level, ready, buttons, null)
  }
  const up = buttons.jump ? Math.min(CLIMB_SPEED, jeff.y - vine.top) : 0
  const moved = up > 0 ? moveY(level, jeff, -up, null) : jeff
  return {
    ...moved,
    x: vine.x,
    speedX: 0,
    speedY: 0,
    form: null,
    isGrounded: false,
    isClimbing: true,
    lateJump: 0,
    earlyJump: 0,
    held: buttons,
  }
}
