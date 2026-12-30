import { groundOf } from "@/src/sim/blocks"
import { FIRST_LEVEL_SECTIONS } from "@/src/sim/firstLevel"
import { isSolid } from "@/src/sim/level"
import { TILE } from "@/src/sim/units"
import type { World } from "@/src/sim/world"
import type { Held, play } from "./play"

type Game = ReturnType<typeof play>
type Who = "jeff" | "jacob"
type Section = keyof typeof FIRST_LEVEL_SECTIONS

const SHIELD = { transform: true }

/** Two players who know what to do. Places are columns of the level. */
const createPair = (game: Game) => {
  const step = (held: Held) => {
    game.step(held)
    const { outcome, players } = game.world
    if (outcome && !outcome.isWon) {
      const column = Math.floor(players[outcome.who].x / TILE)
      throw new Error(`${JSON.stringify(outcome)} at column ${column}`)
    }
  }
  const until = (isSo: (world: World) => boolean, held: () => Held) => {
    for (let i = 0; !isSo(game.world); i += 1) {
      const { jeff, jacob } = game.world.players
      if (i > 900) {
        const at = [jeff, jacob].map(({ x, y }) => [x / TILE, y / TILE])
        throw new Error(`Stuck at ${JSON.stringify(at)}`)
      }
      if (game.world.outcome) return
      step(held())
    }
  }
  const columnOf = (who: Who) => game.world.players[who].x / TILE

  /** Runs right, and jumps at walls, at edges with nothing below, and over shots. */
  const running = (who: Who, to: number) => {
    const { x, y, speedY, isGrounded } = game.world.players[who]
    if (x / TILE >= to) return {}
    const ground = groundOf(game.level, game.world.blocks)
    const ahead = Math.floor((x + TILE * 0.45) / TILE)
    const feet = Math.ceil(y / TILE) - 1
    const isAtWall = isSolid(ground, ahead, feet)
    const isAtPit = !ground.rows.some(
      (_, row) => row > feet && isSolid(ground, ahead, row),
    )
    const isShotAt = game.world.shots.some(
      (shot) =>
        shot.x > x && shot.x - x < 2.9 * TILE && Math.abs(shot.y - y) < TILE,
    )
    return {
      right: true,
      jump: speedY < 0 || (isGrounded && (isAtWall || isAtPit || isShotAt)),
    }
  }
  const isStanding = (who: Who, { players }: World) =>
    players[who].isGrounded && !players[who].isPulled

  const pair = {
    /** Both run to a column, or one does while the other holds something. */
    run(to: { jeff?: number; jacob?: number }, held: Held = {}) {
      until(
        (world) =>
          (["jeff", "jacob"] as const).every(
            (who) =>
              to[who] === undefined ||
              (columnOf(who) >= to[who] && isStanding(who, world)),
          ),
        () => ({
          jeff: to.jeff === undefined ? held.jeff : running("jeff", to.jeff),
          jacob:
            to.jacob === undefined ? held.jacob : running("jacob", to.jacob),
        }),
      )
    },
    both: (to: number) => pair.run({ jeff: to, jacob: to }),
    /** Jacob walks behind his shield. */
    shield(to: number, jeff: Held["jeff"] = {}) {
      until(
        () => columnOf("jacob") >= to,
        () => ({ jeff, jacob: { ...SHIELD, right: true } }),
      )
    },
    pull(who: Who, held: Held = {}) {
      const other = who === "jeff" ? "jacob" : "jeff"
      step({ ...held, [who]: { ...held[who], grab: true } })
      if (!game.world.players[other].isPulled) throw new Error("Out of reach")
      until(
        (world) => isStanding(other, world),
        () => ({ [who]: held[who] }),
      )
    },
    /** Jeff gets on Jacob's shield, and from there onto a wall to the right. */
    lift(wall: number) {
      pair.run({ jacob: wall - 0.6, jeff: wall - 2.2 })
      const top = game.world.players.jacob.y
      const isUp = (world: World) =>
        isStanding("jeff", world) && world.players.jeff.y < top - TILE
      const rise = () => {
        const { speedY, isGrounded, held } = game.world.players.jeff
        return {
          jeff: {
            right: columnOf("jeff") < wall - 0.6 || speedY < 0,
            jump: speedY < 0 || (isGrounded && !held.jump),
          },
          jacob: SHIELD,
        }
      }
      until(isUp, rise)
      const shield = game.world.players.jeff.y
      until(
        (world) =>
          isStanding("jeff", world) && world.players.jeff.y < shield - TILE,
        rise,
      )
      pair.run({ jeff: wall + 0.6 }, { jacob: SHIELD })
    },
    climb(wall: number) {
      pair.lift(wall)
      pair.pull("jeff")
    },
    /** Jeff is the bridge over a pit of five tiles that starts at a column. */
    bridge(pit: number, isShotAt = false) {
      pair.both(pit - 0.6)
      if (isShotAt) pair.shield(pit + 5.6, { transform: true })
      else pair.run({ jacob: pit + 5.6 }, { jeff: { transform: true } })
      pair.pull("jacob", isShotAt ? { jacob: SHIELD } : {})
    },
  }
  return pair
}

type Pair = ReturnType<typeof createPair>

/** How each section is passed. `at` is where it starts. */
const SOLUTIONS: Record<Section, (pair: Pair, at: number) => void> = {
  start: (pair, at) => pair.both(at + 16),
  hills: (pair, at) => pair.both(at + 21),
  bridge: (pair, at) => pair.bridge(at + 5),
  step: (pair, at) => pair.climb(at + 8),
  crumbling: (pair, at) => pair.both(at + 21),
  cannon: (pair, at) => pair.both(at + 18),
  tunnel(pair, at) {
    pair.both(at + 1)
    pair.shield(at + 8)
    pair.pull("jacob", { jacob: SHIELD })
    pair.shield(at + 15.8)
    pair.pull("jacob", { jacob: SHIELD })
  },
  gate(pair, at) {
    pair.both(at + 5.4)
    pair.run({ jacob: at + 12.6 })
    pair.pull("jacob")
  },
  split(pair, at) {
    pair.lift(at + 8)
    pair.run({ jeff: at + 13.4 })
    pair.run({ jacob: at + 13 })
    // The cannon has a clear shot now.
    pair.shield(at + 15.6)
    pair.shield(at + 22.4, { right: true })
    pair.run({ jeff: at + 21.8 }, { jacob: SHIELD })
    pair.shield(at + 27)
    pair.both(at + 29)
  },
  crossing(pair, at) {
    pair.bridge(at + 7, true)
    pair.shield(at + 17.8)
    pair.pull("jacob", { jacob: SHIELD })
  },
  climb(pair, at) {
    pair.climb(at + 7)
    pair.bridge(at + 13)
    pair.climb(at + 25)
    pair.both(at + 52)
  },
  end: (pair, at) => pair.both(at + 6),
}

/** Plays the first level, from the start of a section or all of it. */
export const playAsPair = (game: Game, from: Section = "start") => {
  const pair = createPair(game)
  const names = Object.keys(FIRST_LEVEL_SECTIONS) as Section[]
  for (const name of names.slice(names.indexOf(from))) {
    try {
      SOLUTIONS[name](pair, FIRST_LEVEL_SECTIONS[name])
    } catch (error) {
      throw new Error(`In "${name}": ${String(error)}`, { cause: error })
    }
  }
}
