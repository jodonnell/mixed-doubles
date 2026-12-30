import { isSolid } from "@/src/sim/level"
import { TILE } from "@/src/sim/units"
import type { World } from "@/src/sim/world"
import type { play } from "./play"

type Game = ReturnType<typeof play>
type Who = "jeff" | "jacob"

/** Wider than either of them can jump. */
const WIDE_PIT = 5

/** The first and last column of each pit that is too wide to jump. */
const widePits = ({ level }: Game): { first: number; last: number }[] => {
  const bottom = level.rows.length - 1
  const pits: { first: number; last: number }[] = []
  let first = 0
  for (let column = 0; column <= level.columns; column += 1) {
    if (column < level.columns && !isSolid(level, column, bottom)) continue
    if (column - first >= WIDE_PIT) pits.push({ first, last: column - 1 })
    first = column + 1
  }
  return pits
}

/** Runs to the right, and jumps at walls and small pits. */
const runRight = ({ level, world }: Game, who: Who, to: number) => {
  const { x, y, speedY, isGrounded } = world.players[who]
  if (x >= to) return {}
  const ahead = Math.floor((x + TILE / 2) / TILE)
  const feet = Math.ceil(y / TILE) - 1
  const isAtWall = isSolid(level, ahead, feet)
  const isAtPit = !isSolid(level, ahead, level.rows.length - 1)
  // Held on the way up, for a high jump
  const isRising = speedY < 0
  return {
    right: true,
    jump: isRising || (isGrounded && (isAtWall || isAtPit)),
  }
}

const isTogether = ({ players: { jeff, jacob } }: World) =>
  jeff.isGrounded && !jeff.isPulled && Math.abs(jeff.x - jacob.x) < TILE

/** Plays a level through as two players who know what to do. */
export const playAsPair = (game: Game) => {
  const step = (held: Parameters<Game["step"]>[0]) => {
    game.step(held)
    const { outcome } = game.world
    if (outcome && !outcome.isWon) {
      throw new Error(`Lost: ${JSON.stringify(outcome)}`)
    }
  }
  const runTo = (to: number) => {
    const isThere = ({ players }: World) =>
      [players.jeff, players.jacob].every((p) => p.x >= to && p.isGrounded)
    while (!isThere(game.world) && !game.world.outcome) {
      step({
        jeff: runRight(game, "jeff", to),
        jacob: runRight(game, "jacob", to),
      })
    }
  }
  /** Jacob goes ahead with the shield up, and pulls Jeff over once he is there. */
  const shieldTo = (to: number, isBridged: boolean) => {
    while (game.world.players.jacob.x < to) {
      step({
        jeff: { transform: isBridged },
        jacob: { transform: true, right: true },
      })
    }
    step({ jacob: { transform: true, grab: true } })
    while (!isTogether(game.world)) step({ jacob: { transform: true } })
  }

  const pits = widePits(game).map(({ first, last }) => ({
    from: (first - 0.5) * TILE,
    to: (last + 1.5) * TILE,
    isBridged: true,
  }))
  const cannons = game.level.cannons.map(({ x }) => ({
    from: x - 6 * TILE,
    to: x + TILE,
    isBridged: false,
  }))
  const obstacles = [...pits, ...cannons].sort((a, b) => a.from - b.from)
  for (const { from, to, isBridged } of obstacles) {
    runTo(from)
    shieldTo(to, isBridged)
  }
  runTo(game.level.finish ?? 0)
}
