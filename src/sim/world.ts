import { bridgeOf, moveJeff } from "./bridge"
import { NO_BUTTONS, type Buttons } from "./buttons"
import type { Level } from "./level"
import { BODY_WIDTH, createPlayer, movePlayer, type Player } from "./player"
import { movePulled, startPulled, startsPull } from "./pull"
import { TILE } from "./units"

/** How much of the level is in view. */
export const VIEW_WIDTH = 20 * TILE

/** One of something for each player. */
export type Both<T> = Readonly<{ jeff: T; jacob: T }>
type Who = keyof Both<unknown>

/** How the game ended. A mistake of one player is the end for both. */
type Outcome =
  | Readonly<{ isWon: true }>
  | Readonly<{ isWon: false; who: Who; how: "edge" | "fall" }>

/** Everything that changes as the game goes on. It is never changed in place. */
export type World = Readonly<{
  /** The left edge of the view. */
  camera: number
  players: Both<Player>
  /** Missing while the game goes on. */
  outcome: Outcome | null
}>

export const createWorld = (level: Level): World => ({
  camera: 0,
  players: {
    jeff: createPlayer(level.jeffStart, NO_BUTTONS),
    jacob: createPlayer(level.jacobStart, NO_BUTTONS),
  },
  outcome: null,
})

/** Nobody can run ahead of the view. */
const keepInView = (player: Player, camera: number): Player => ({
  ...player,
  x: Math.min(player.x, camera + VIEW_WIDTH - BODY_WIDTH / 2),
})

const findOutcome = (
  level: Level,
  { camera, players }: World,
): Outcome | null => {
  for (const who of ["jeff", "jacob"] as const) {
    const { x, y } = players[who]
    if (x - BODY_WIDTH / 2 <= camera) return { isWon: false, who, how: "edge" }
    if (y > level.rows.length * TILE) return { isWon: false, who, how: "fall" }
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
  if (startsPull(jeff, jacob, buttons.jeff)) {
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
  const camera = world.camera + level.scrollSpeed
  const before = startPulls(world.players, buttons)
  const jeff = before.jeff.isPulled
    ? movePulled(before.jeff, before.jacob, buttons.jeff)
    : moveJeff(level, before.jeff, buttons.jeff)
  const jacob = before.jacob.isPulled
    ? movePulled(before.jacob, before.jeff, buttons.jacob)
    : movePlayer(level, before.jacob, buttons.jacob, bridgeOf(jeff))
  const next: World = {
    ...world,
    camera,
    players: {
      jeff: keepInView(jeff, camera),
      jacob: keepInView(jacob, camera),
    },
  }
  return { ...next, outcome: findOutcome(level, next) }
}
