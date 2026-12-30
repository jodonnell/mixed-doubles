import { bridgeOf, moveJeff } from "./bridge"
import { NO_BUTTONS, type Buttons } from "./buttons"
import type { Level } from "./level"
import { BODY_WIDTH, createPlayer, movePlayer, type Player } from "./player"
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

export const stepWorld = (
  level: Level,
  world: World,
  buttons: Both<Buttons>,
): World => {
  if (world.outcome) return world
  const camera = world.camera + level.scrollSpeed
  const jeff = moveJeff(level, world.players.jeff, buttons.jeff)
  const jacob = movePlayer(
    level,
    world.players.jacob,
    buttons.jacob,
    bridgeOf(jeff),
  )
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
