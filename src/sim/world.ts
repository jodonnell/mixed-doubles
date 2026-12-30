import { NO_BUTTONS, type Buttons } from "./buttons"
import type { Level } from "./level"
import { createPlayer, movePlayer, type Player } from "./player"

/** One of something for each player. */
export type Both<T> = Readonly<{ jeff: T; jacob: T }>

/** Everything that changes as the game goes on. It is never changed in place. */
export type World = Readonly<{
  players: Both<Player>
}>

export const createWorld = (level: Level): World => ({
  players: {
    jeff: createPlayer(level.jeffStart, NO_BUTTONS),
    jacob: createPlayer(level.jacobStart, NO_BUTTONS),
  },
})

export const stepWorld = (
  level: Level,
  world: World,
  buttons: Both<Buttons>,
): World => ({
  players: {
    jeff: movePlayer(level, world.players.jeff, buttons.jeff),
    jacob: movePlayer(level, world.players.jacob, buttons.jacob),
  },
})
