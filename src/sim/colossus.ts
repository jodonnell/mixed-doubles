import { findBarriers, findSwitches, type Blocks } from "./blocks"
import { overlaps, type Box } from "./box"
import type { Level, Target } from "./level"
import { STEPS_PER_SECOND } from "./pace"
import type { Shot } from "./shots"
import { HEIGHT_ABOVE_FLOOR, SHOT_SPEED } from "./shots"
import { PIXEL, TILE } from "./units"

/*
 * A giant of stone who comes after the players, at the left of the view. He can't be fought:
 * he has to be survived, until the ruins have come down on him often enough.
 */

export const FIST_WIDTH = 92 * PIXEL
export const FIST_HEIGHT = 84 * PIXEL
/** From how high above the ground the fist comes down. */
export const FIST_RAISED = 6 * TILE

/** How long he aims, for everybody to see it. */
export const FIST_DROPS_AT = 1.3 * STEPS_PER_SECOND
export const FIST_LANDS_AT = FIST_DROPS_AT + 9
/** How long an attack takes, until he has his hand back. */
export const ATTACK_STEPS = 2.4 * STEPS_PER_SECOND
/** When a rock leaves his hand. */
export const THROWS_AT = 1.3 * STEPS_PER_SECOND
const REST_STEPS = 1.2 * STEPS_PER_SECOND
/** For how long he sees stars after the ruins came down on him, and after a hit on the shield. */
const DAZED_STEPS = 3.5 * STEPS_PER_SECOND
const SORE_STEPS = STEPS_PER_SECOND

/** How far into the view he can strike. */
const REACH = { from: 3 * TILE, to: 16 * TILE }
/** How far the players can have got past a place before he forgets about it. */
const PAST = 2 * TILE
/** How far into the view his feet are. */
const STANDS_AT = TILE

export type Attack = Target & Readonly<{ since: number }>

export type Colossus = Readonly<{
  attack: Attack | null
  /** How many more steps he waits before the next one. */
  rest: number
  /** The weak points of the ruins that have come down on him. */
  hits: readonly string[]
  dazed: number
  /** The step in which he fell, once he couldn't follow. */
  fallenAt: number | null
}>

/** What holds the ruins up over him: barriers to smash, and switches. */
const weakPointsOf = (level: Level): { name: string; column: number }[] => [
  ...new Map(
    [
      ...findBarriers(level).map(({ column }) => ({
        name: String(column),
        column,
      })),
      ...findSwitches(level).map(({ mark, column }) => ({
        name: mark,
        column,
      })),
    ].map((each) => [each.name, each]),
  ).values(),
]

/** He remembers what came down on him before a checkpoint. */
export const createColossus = (level: Level, from: number): Colossus | null =>
  level.chaseEnd === null
    ? null
    : {
        attack: null,
        rest: REST_STEPS,
        hits: weakPointsOf(level)
          .filter(({ column }) => column * TILE < from)
          .map(({ name }) => name),
        dazed: 0,
        fallenAt: null,
      }

/** Where his fist is. It hurts only on its way down. */
export const fistOf = (colossus: Colossus | null): Box | null => {
  const attack = colossus?.attack
  if (attack?.kind !== "fist") return null
  const { at, since } = attack
  if (since < FIST_DROPS_AT || since > FIST_LANDS_AT) return null
  const left = FIST_LANDS_AT - since
  const up = Math.floor((FIST_RAISED * left) / (FIST_LANDS_AT - FIST_DROPS_AT))
  return {
    left: at.x - FIST_WIDTH / 2,
    right: at.x + FIST_WIDTH / 2,
    top: at.y - up - FIST_HEIGHT,
    bottom: at.y - up,
  }
}

const nearest = (targets: readonly Target[], x: number): Target | null =>
  targets.reduce<Target | null>(
    (best, each) =>
      best && Math.abs(best.at.x - x) <= Math.abs(each.at.x - x) ? best : each,
    null,
  )

type Scene = Readonly<{
  step: number
  camera: number
  blocks: Blocks
  /** The middle between the players. */
  middle: number
  /** What Jacob's shield covers from above. */
  roof: Box | null
}>

/** One step of his. He may throw something in it. */
export const stepColossus = (
  level: Level,
  colossus: Colossus,
  { step, camera, blocks, middle, roof }: Scene,
): Readonly<{ colossus: Colossus; thrown: readonly Shot[] }> => {
  const only = (next: Colossus) => ({ colossus: next, thrown: [] })
  if (colossus.fallenAt !== null) return only(colossus)
  if (level.chaseEnd !== null && camera + STANDS_AT >= level.chaseEnd) {
    return only({ ...colossus, attack: null, dazed: 0, fallenAt: step })
  }
  const fresh = weakPointsOf(level).filter(
    ({ name, column }) =>
      !colossus.hits.includes(name) &&
      (blocks.smashed.includes(column) || blocks.openGates.includes(name)),
  )
  if (fresh.length > 0) {
    const hits = [...colossus.hits, ...fresh.map(({ name }) => name)]
    return only({ ...colossus, attack: null, hits, dazed: DAZED_STEPS })
  }
  if (colossus.dazed > 0) {
    return only({ ...colossus, dazed: colossus.dazed - 1, rest: REST_STEPS })
  }
  if (!colossus.attack) {
    if (colossus.rest > 0) return only({ ...colossus, rest: colossus.rest - 1 })
    const target = nearest(
      level.targets.filter(
        ({ at }) =>
          at.x > Math.max(camera + REACH.from, middle - PAST) &&
          at.x < camera + REACH.to,
      ),
      middle,
    )
    return only({ ...colossus, attack: target && { ...target, since: 0 } })
  }
  const attack = { ...colossus.attack, since: colossus.attack.since + 1 }
  if (attack.since >= ATTACK_STEPS) {
    return only({ ...colossus, attack: null, rest: REST_STEPS })
  }
  const next = { ...colossus, attack }
  const fist = fistOf(next)
  if (fist && roof && overlaps(fist, roof)) {
    return only({ ...colossus, attack: null, dazed: SORE_STEPS })
  }
  if (attack.kind === "throw" && attack.since === THROWS_AT) {
    const y = attack.at.y - HEIGHT_ABOVE_FLOOR
    return { colossus: next, thrown: [{ x: camera, y, speedX: SHOT_SPEED }] }
  }
  return only(next)
}
