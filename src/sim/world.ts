import { bridgeOf, moveJeff } from "./bridge"
import { overlaps } from "./box"
import { NO_BUTTONS, type Buttons } from "./buttons"
import type { Level } from "./level"
import { BODY_HEIGHT, BODY_WIDTH, createPlayer, type Player } from "./player"
import { movePulled, startPulled, startsPull } from "./pull"
import { moveJacob, shieldOf } from "./shield"
import { boxOfShot, moveShots, type Shot } from "./shots"
import { TILE } from "./units"

/** How much of the level is in view. */
export const VIEW_WIDTH = 20 * TILE

/**
 * How far into the view the player behind can get before it hurries along. Else
 * its right edge would hold players back in the middle of a jump.
 */
const FAR_AHEAD = 0.5 * VIEW_WIDTH

/** One of something for each player. */
export type Both<T> = Readonly<{ jeff: T; jacob: T }>
export type Who = keyof Both<unknown>

/** How the game ended. A mistake of one player is the end for both. */
export type Outcome =
  | Readonly<{ isWon: true }>
  | Readonly<{ isWon: false; who: Who; how: "edge" | "fall" | "shot" }>

/** Everything that changes as the game goes on. It is never changed in place. */
export type World = Readonly<{
  /** How many steps have gone by. */
  step: number
  /** The left edge of the view. */
  camera: number
  players: Both<Player>
  shots: readonly Shot[]
  /** Missing while the game goes on. */
  outcome: Outcome | null
}>

export const createWorld = (level: Level): World => ({
  step: 0,
  camera: 0,
  players: {
    jeff: createPlayer(level.jeffStart, NO_BUTTONS),
    jacob: createPlayer(level.jacobStart, NO_BUTTONS),
  },
  shots: [],
  outcome: null,
})

/** It never stops or goes back. */
const moveCamera = (level: Level, { camera, players }: World): number =>
  Math.max(
    camera + level.scrollSpeed,
    Math.min(players.jeff.x, players.jacob.x) - FAR_AHEAD,
  )

/** Nobody can run ahead of the view. */
const keepInView = (player: Player, camera: number): Player => ({
  ...player,
  x: Math.min(player.x, camera + VIEW_WIDTH - BODY_WIDTH / 2),
})

/** A bridge lies under the shots, and nothing hits a player who is being pulled. */
const isHit = (who: Who, player: Player, shots: readonly Shot[]): boolean => {
  if (player.isPulled || (who === "jeff" && player.isTransformed)) return false
  const body = {
    left: player.x - BODY_WIDTH / 2,
    right: player.x + BODY_WIDTH / 2,
    top: player.y - BODY_HEIGHT,
    bottom: player.y,
  }
  return shots.some((shot) => overlaps(boxOfShot(shot), body))
}

const findOutcome = (
  level: Level,
  { camera, players, shots }: World,
): Outcome | null => {
  for (const who of ["jeff", "jacob"] as const) {
    const { x, y } = players[who]
    if (x - BODY_WIDTH / 2 <= camera) return { isWon: false, who, how: "edge" }
    if (y > level.rows.length * TILE) return { isWon: false, who, how: "fall" }
    if (isHit(who, players[who], shots)) {
      return { isWon: false, who, how: "shot" }
    }
  }
  const { finish } = level
  if (finish === null) return null
  const isWon = players.jeff.x >= finish && players.jacob.x >= finish
  return isWon ? { isWon } : null
}

/** Marks the player whom the other one starts to pull. Of two who both do, it is Jeff who pulls. */
const startPulls = (
  { jeff, jacob }: Both<Player>,
  buttons: Both<Buttons>,
): Both<Player> => {
  // A bridge has no hands. Jacob has one free behind his shield.
  if (!jeff.isTransformed && startsPull(jeff, jacob, buttons.jeff)) {
    return { jeff, jacob: startPulled(jacob) }
  }
  if (startsPull(jacob, jeff, buttons.jacob)) {
    return { jeff: startPulled(jeff), jacob }
  }
  return { jeff, jacob }
}

export const stepWorld = (
  level: Level,
  world: World,
  buttons: Both<Buttons>,
): World => {
  if (world.outcome) return world
  const camera = moveCamera(level, world)
  const before = startPulls(world.players, buttons)
  const jeff = before.jeff.isPulled
    ? movePulled(before.jeff, before.jacob, buttons.jeff)
    : moveJeff(level, before.jeff, buttons.jeff)
  const jacob = before.jacob.isPulled
    ? movePulled(before.jacob, before.jeff, buttons.jacob)
    : moveJacob(level, before.jacob, buttons.jacob, bridgeOf(jeff))
  const step = world.step + 1
  const shield = shieldOf(jacob)
  const shots = moveShots(level, world.shots, step, {
    left: camera,
    right: camera + VIEW_WIDTH,
  }).filter((shot) => !shield || !overlaps(boxOfShot(shot), shield))
  const next: World = {
    ...world,
    step,
    camera,
    shots,
    players: {
      jeff: keepInView(jeff, camera),
      jacob: keepInView(jacob, camera),
    },
  }
  return { ...next, outcome: findOutcome(level, next) }
}
