import { groundOf, smashBlocks, stepBlocks, type Blocks } from "./blocks"
import { smashingOf } from "./ball"
import { createColossus, fistOf, stepColossus, type Colossus } from "./colossus"
import { bridgeOf } from "./bridge"
import { moveHanging } from "./glider"
import { moveJacob, topOf } from "./jacob"
import { moveJeff } from "./jeff"
import { overlaps, type Box } from "./box"
import { NO_BUTTONS, type Buttons } from "./buttons"
import { scrollSpeedAt, type Level, type Place } from "./level"
import { bodyOf, BODY_WIDTH, carry, createPlayer, type Player } from "./player"
import { movePulled, startPulled, startsHanging, startsPull } from "./pull"
import { boxOfRock, moveRocks, type Rock } from "./rocks"
import { roofOf, shieldOf } from "./shield"
import { boxOfShot, moveShots, type Shot } from "./shots"
import { PIXEL, TILE } from "./units"

/** How much of the level is in view. */
export const VIEW_WIDTH = 20 * TILE

/**
 * How far into the view the player behind can get before it hurries along. Else
 * its right edge would hold players back in the middle of a jump.
 */
const FAR_AHEAD = 0.5 * VIEW_WIDTH

/** How far into the view the place is that sets its speed: where players mostly are. */
const PACED_AT = 7 * TILE

/** One of something for each player. */
export type Both<T> = Readonly<{ jeff: T; jacob: T }>
export type Who = keyof Both<unknown>

/** How the game ended. A mistake of one player is the end for both. */
export type Outcome =
  | Readonly<{ isWon: true }>
  | Readonly<{
      isWon: false
      who: Who
      how: "edge" | "fall" | "shot" | "spikes" | "rock" | "fist" | "boulder"
    }>

/** Everything that changes as the game goes on. It is never changed in place. */
export type World = Readonly<{
  /** How many steps have gone by. */
  step: number
  /** The left edge of the view. */
  camera: number
  players: Both<Player>
  shots: readonly Shot[]
  rocks: readonly Rock[]
  blocks: Blocks
  /** The boss, where there is one. */
  colossus: Colossus | null
  /** The last one that both reached, by its place in the level's list. */
  checkpoint: number | null
  /** Missing while the game goes on. */
  outcome: Outcome | null
}>

/** How far into the view players are who start at a checkpoint. */
const START_AHEAD = 7 * TILE

/** The start of a game: that of the level, or a checkpoint. */
export const createWorld = (
  level: Level,
  checkpoint: number | null = null,
): World => {
  const at = checkpoint === null ? null : level.checkpoints[checkpoint]
  const start = (place: Place, aside: number) =>
    createPlayer(at ? { x: at.x + aside, y: at.y } : place, NO_BUTTONS)
  return {
    step: 0,
    camera: at ? Math.max(0, at.x - START_AHEAD) : 0,
    players: {
      jeff: start(level.jeffStart, -TILE / 2),
      jacob: start(level.jacobStart, TILE / 2),
    },
    shots: [],
    rocks: [],
    blocks: { crumbs: [], openGates: "", smashed: [] },
    colossus: createColossus(level, at?.x ?? 0),
    checkpoint,
    outcome: null,
  }
}

const findCheckpoint = (
  level: Level,
  { players, checkpoint }: World,
): number | null => {
  const behind = Math.min(players.jeff.x, players.jacob.x)
  const reached = level.checkpoints.findLastIndex(({ x }) => behind >= x)
  return reached > (checkpoint ?? -1) ? reached : checkpoint
}

/** It never stops or goes back. While the Colossus is dazed, there is time to breathe. */
const moveCamera = (
  level: Level,
  { camera, players, colossus }: World,
): number => {
  const speed = scrollSpeedAt(level, (camera + PACED_AT) / TILE)
  const isDazed = colossus !== null && colossus.dazed > 0
  return Math.max(
    camera + (isDazed ? Math.floor(speed / 2) : speed),
    Math.min(players.jeff.x, players.jacob.x) - FAR_AHEAD,
  )
}

/** Nobody can run ahead of the view. */
const keepInView = (player: Player, camera: number): Player => ({
  ...player,
  x: Math.min(player.x, camera + VIEW_WIDTH - BODY_WIDTH / 2),
})

/** Nothing hits a player on the other one's arm. */
const isOutOfReach = ({ isPulled, isHanging }: Player) => isPulled || isHanging

const SPIKES_HEIGHT = 20 * PIXEL

const isOnSpikes = (level: Level, player: Player): boolean =>
  !isOutOfReach(player) &&
  level.spikes.some(({ x, y }) =>
    overlaps(bodyOf(player), {
      left: x - TILE / 2,
      right: x + TILE / 2,
      top: y - SPIKES_HEIGHT,
      bottom: y,
    }),
  )

/** A bridge lies under the shots, and rocks break on it. */
const isHit = (player: Player, boxes: readonly Box[]): boolean => {
  if (isOutOfReach(player) || player.form === "bridge") return false
  const body = bodyOf(player)
  return boxes.some((box) => overlaps(box, body))
}

/** As thick as a plank. */
const BRIDGE_HEIGHT = 12 * PIXEL

/** What rocks break on, besides the ground. */
const roofsOf = ({ jeff, jacob }: Both<Player>): Box[] => {
  const roof = roofOf(jacob)
  const bridge = bridgeOf(jeff)
  return [
    ...(roof ? [roof] : []),
    ...(bridge
      ? [
          {
            left: bridge.left,
            right: bridge.right,
            top: bridge.y,
            bottom: bridge.y + BRIDGE_HEIGHT,
          },
        ]
      : []),
  ]
}

const findOutcome = (
  level: Level,
  { camera, players, shots, rocks, colossus }: World,
): Outcome | null => {
  const rockBoxes = rocks.map(boxOfRock)
  const fist = fistOf(colossus)
  for (const who of ["jeff", "jacob"] as const) {
    const { x, y } = players[who]
    if (x - BODY_WIDTH / 2 <= camera) return { isWon: false, who, how: "edge" }
    if (y > level.rows.length * TILE) return { isWon: false, who, how: "fall" }
    // Not from behind, by one that is on its way elsewhere
    const coming = shots.filter(({ x: at, speedX }) => (at - x) * speedX <= 0)
    const hit = coming.find((shot) => isHit(players[who], [boxOfShot(shot)]))
    if (hit) {
      return { isWon: false, who, how: hit.speedX < 0 ? "shot" : "boulder" }
    }
    if (fist && isHit(players[who], [fist])) {
      return { isWon: false, who, how: "fist" }
    }
    if (isHit(players[who], rockBoxes)) {
      return { isWon: false, who, how: "rock" }
    }
    if (isOnSpikes(level, players[who])) {
      return { isWon: false, who, how: "spikes" }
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
  if (startsHanging(jeff, jacob, buttons)) {
    return { jeff: startPulled(jeff), jacob }
  }
  // A bridge has no hands. Jacob has one free behind his shield.
  if (jeff.form === null && startsPull(jeff, jacob, buttons.jeff)) {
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
  const smashing = smashingOf(world.players.jacob)
  const blocks = smashing
    ? smashBlocks(level, world.blocks, smashing)
    : world.blocks
  const ground = groundOf(level, blocks)
  const before = startPulls(world.players, buttons)
  const jacobsStep = topOf(before.jacob)
  const isCarried = before.jeff.isGrounded && before.jeff.y === jacobsStep?.y
  const jeffCarried = isCarried
    ? carry(ground, before.jeff, before.jacob.speedX)
    : before.jeff
  const jeffMoved = before.jeff.isPulled
    ? movePulled(before.jeff, before.jacob, buttons.jeff)
    : before.jeff.isHanging
      ? before.jeff
      : moveJeff(ground, jeffCarried, buttons.jeff, jacobsStep)
  const jacob = before.jacob.isPulled
    ? movePulled(before.jacob, before.jeff, buttons.jacob)
    : moveJacob(ground, before.jacob, buttons.jacob, jeffMoved)
  const jeff = before.jeff.isHanging
    ? moveHanging(before.jeff, jacob, buttons.jeff)
    : jeffMoved
  const step = world.step + 1
  const shield = shieldOf(jacob)
  const view = { left: camera, right: camera + VIEW_WIDTH }
  const shots = moveShots(ground, world.shots, step, view).filter(
    (shot) => !shield || !overlaps(boxOfShot(shot), shield),
  )
  const roofs = roofsOf({ jeff, jacob })
  const nextBlocks = stepBlocks(level, blocks, [jeff, jacob])
  const boss =
    world.colossus &&
    stepColossus(level, world.colossus, {
      step,
      camera,
      blocks: nextBlocks,
      middle: (jeff.x + jacob.x) / 2,
      roof: roofOf(jacob),
    })
  const next: World = {
    ...world,
    step,
    camera,
    shots: [...shots, ...(boss?.thrown ?? [])],
    rocks: moveRocks(ground, world.rocks, step, view, roofs),
    blocks: nextBlocks,
    colossus: boss?.colossus ?? null,
    players: {
      jeff: keepInView(jeff, camera),
      jacob: keepInView(jacob, camera),
    },
  }
  return {
    ...next,
    checkpoint: findCheckpoint(level, next),
    outcome: findOutcome(level, next),
  }
}
