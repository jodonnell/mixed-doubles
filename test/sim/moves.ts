import { groundOf } from "@/src/sim/blocks"
import { isSolid } from "@/src/sim/level"
import { FIST_DROPS_AT } from "@/src/sim/colossus"
import { ROCK_STEPS, sinceFall } from "@/src/sim/rocks"
import { PIXEL, TILE } from "@/src/sim/units"
import type { World } from "@/src/sim/world"
import type { Held, play } from "./play"

export type Game = ReturnType<typeof play>
type Who = "jeff" | "jacob"

export const SHIELD = { x: true }

/** Two players who know what to do. Places are columns of the level. */
export const createPair = (game: Game) => {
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
  const isGrounded = (who: Who) => game.world.players[who].isGrounded
  const columnOf = (who: Who) => game.world.players[who].x / TILE

  /** Whether a rock comes down on whoever runs on from here. */
  const isRockAhead = (who: Who) => {
    const { step, players } = game.world
    return game.level.rocks.some((spot) => {
      const ahead = spot.x - players[who].x
      if (ahead < -0.8 * TILE || ahead > 5 * TILE) return false
      const from = Math.max(0, ahead - 0.8 * TILE) / (4 * PIXEL)
      const to = (ahead + 0.8 * TILE) / (4 * PIXEL)
      const since = sinceFall(spot, step)
      const isFalling = (after: number) => (since + after) % ROCK_STEPS < 65
      return isFalling(from) || isFalling(to)
    })
  }

  /** Which way to go to get out from under the fist of the Colossus: 0 is to stay. */
  const awayFromFist = (who: Who): -1 | 0 | 1 | null => {
    const attack = game.world.colossus?.attack
    if (attack?.kind !== "fist" || attack.since > FIST_DROPS_AT + 10) {
      return null
    }
    const { x } = game.world.players[who]
    const half = 1.6 * TILE
    if (x > attack.at.x + half) return null
    const left = FIST_DROPS_AT - attack.since
    const steps = (attack.at.x + half - x) / (4 * PIXEL) + 10
    if (steps < left) return 1
    return x > attack.at.x - half ? -1 : 0
  }

  /** Runs right, and jumps at walls, at edges with nothing below, and over shots. */
  const running = (who: Who, to: number) => {
    const { x, y, speedY, isGrounded } = game.world.players[who]
    if (x / TILE >= to) return {}
    if (isGrounded && isRockAhead(who)) return {}
    const away = awayFromFist(who)
    if (isGrounded && away === 0) return {}
    if (isGrounded && away === -1) return { left: true }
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
    /** Jeff keeps below the roof of the shield. */
    huddle(to: number) {
      until(
        () => columnOf("jacob") >= to,
        () => {
          const apart = columnOf("jacob") - columnOf("jeff")
          return {
            jeff: { right: apart > 0.3, left: apart < -0.1 },
            jacob: { ...SHIELD, right: apart < 0.8 },
          }
        },
      )
    },
    /** The other way round: Jacob looks back, and Jeff keeps in front. */
    retreat(to: number) {
      if (game.world.players.jacob.facing > 0) step({ jacob: { left: true } })
      until(
        () => columnOf("jacob") >= to,
        () => {
          const apart = columnOf("jeff") - columnOf("jacob")
          return {
            jeff: { right: apart < 0.2, left: apart > 0.6 },
            jacob: { ...SHIELD, right: apart > -0.1 },
          }
        },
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
    /** Jeff gets on the vine in a column, and up to the ground beside it, that starts at a row. */
    vineUp(column: number, row: number, isHigh = false, isShotAt = isHigh) {
      const jacob = isShotAt ? SHIELD : {}
      pair.run({ jacob: column - 0.7 - (isHigh ? 0 : 1) })
      if (isHigh) {
        const top = game.world.players.jacob.y
        pair.run({ jeff: column - 2 }, { jacob })
        until(
          (world) =>
            isStanding("jeff", world) && world.players.jeff.y < top - TILE,
          () => ({
            jeff: {
              right: columnOf("jeff") < column - 1,
              jump: !game.world.players.jeff.held.jump || !isGrounded("jeff"),
            },
            jacob,
          }),
        )
        step({ jacob })
      }
      until(
        ({ players }) =>
          players.jeff.isClimbing && players.jeff.y <= row * TILE,
        () => ({
          jeff: {
            right: columnOf("jeff") < column + 0.4,
            jump: columnOf("jeff") > column - (isHigh ? 1 : 0.2),
          },
          jacob,
        }),
      )
      step({ jacob })
      until(
        (world) => isStanding("jeff", world),
        () => ({ jeff: { right: true, jump: true }, jacob }),
      )
    },
    /** And then pulls Jacob up after him. */
    vine(column: number, row: number, isHigh = false) {
      pair.vineUp(column, row, isHigh)
      pair.pull("jeff")
    },
    /** Jeff goes from vine to vine, and on to the other side. */
    swing(edge: number, vines: readonly number[], to: number, held?: Held) {
      pair.run({ jeff: edge - 0.5 }, held)
      for (const column of vines) {
        until(
          ({ players }) => players.jeff.isClimbing && columnOf("jeff") > column,
          () => ({ ...held, jeff: { right: true, jump: true } }),
        )
        // Only a new press is a hop.
        step({ ...held, jeff: { jump: true } })
        until(
          ({ players }) => players.jeff.y < 4 * TILE,
          () => ({ ...held, jeff: { jump: true } }),
        )
      }
      until(
        (world) => columnOf("jeff") > to && isStanding("jeff", world),
        () => ({
          ...held,
          jeff: { right: columnOf("jeff") < to + 0.4, jump: true },
        }),
      )
    },
    climb(wall: number) {
      pair.lift(wall)
      pair.pull("jeff")
    },
    /** Jeff is the bridge over a pit of five tiles that starts at a column. */
    bridge(pit: number, isShotAt = false) {
      pair.both(pit - 0.6)
      if (isShotAt) pair.shield(pit + 5.6, { y: true })
      else pair.run({ jacob: pit + 5.6 }, { jeff: { y: true } })
      pair.pull("jacob", isShotAt ? { jacob: SHIELD } : {})
    },
    /** Jacob goes up Jeff's ladder, to the top of a wall that starts at a column. */
    ladder(wall: number, row: number, isShotAt = false) {
      pair.run({ jeff: wall - 0.6, jacob: wall - 2 })
      const jeff = { x: true }
      until(
        (world) =>
          isStanding("jacob", world) && world.players.jacob.y <= row * TILE,
        () => {
          const { x, y } = game.world.players.jacob
          const isShot = game.world.shots.some(
            (shot) =>
              shot.x > x && shot.x - x < 2 * TILE && y < (row + 2) * TILE,
          )
          return {
            jeff,
            jacob:
              isShot && isShotAt
                ? { x: true, jump: true }
                : { right: true, jump: true },
          }
        },
      )
      if (isShotAt) return
      pair.run({ jacob: wall + 0.6 }, { jeff })
      pair.pull("jacob")
    },
    /** Jeff throws Jacob up a wall. */
    spring(wall: number) {
      pair.run({ jeff: wall - 1.5, jacob: wall - 4 })
      until(
        (world) =>
          columnOf("jacob") >= wall + 0.6 && isStanding("jacob", world),
        () => ({
          jeff: { b: true },
          jacob: { right: columnOf("jacob") < wall + 0.8 },
        }),
      )
      pair.pull("jacob")
    },
    /** And over a chasm, with Jeff below the glider. */
    glide(edge: number, to: number) {
      pair.run({ jeff: edge - 0.6, jacob: edge - 3 })
      until(
        ({ players }) => players.jacob.isLaunched,
        () => ({ jeff: { b: true }, jacob: { right: true } }),
      )
      const jacob = { right: true, y: true }
      for (let i = 0; i < 8; i += 1) step({ jacob })
      step({ jeff: { grab: true }, jacob })
      until(
        (world) => columnOf("jacob") > to && isStanding("jacob", world),
        () => ({ jacob: { ...jacob, right: columnOf("jacob") < to + 0.5 } }),
      )
      until(
        (world) => isStanding("jeff", world),
        () => ({}),
      )
    },
    /** From high enough, Jacob gets over with a jump, and takes Jeff along. */
    carry(edge: number, to: number) {
      pair.run({ jeff: edge - 1, jacob: edge - 0.5 })
      const jacob = { right: true, y: true }
      step({ jacob: { right: true, jump: true } })
      for (let i = 0; i < 16; i += 1) {
        step({ jacob: { right: true, jump: true } })
      }
      step({ jacob })
      step({ jeff: { grab: true }, jacob })
      until(
        (world) => columnOf("jacob") > to && isStanding("jacob", world),
        () => ({ jacob: { ...jacob, right: columnOf("jacob") < to + 0.5 } }),
      )
      until(
        (world) => isStanding("jeff", world),
        () => ({}),
      )
    },
    back(to: number, jeff: Held["jeff"]) {
      until(
        (world) => columnOf("jacob") <= to && isStanding("jacob", world),
        () => ({ jeff, jacob: { left: true } }),
      )
    },
    /** Jacob rolls until he is through a barrier. */
    smash(barrier: number, jeff: Held["jeff"] = {}) {
      until(
        () => columnOf("jacob") > barrier + 1.6,
        () => ({ jeff, jacob: { right: true, b: true } }),
      )
    },
  }
  return pair
}
