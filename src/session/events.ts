import { findBarriers } from "@/src/sim/blocks"
import { overlaps } from "@/src/sim/box"
import { isSolid, type Level, type Place } from "@/src/sim/level"
import { boxOfRock, shakingOf } from "@/src/sim/rocks"
import { roofOf, shieldOf } from "@/src/sim/shield"
import { boxOfShot, SHOT_SPEED } from "@/src/sim/shots"
import { TILE } from "@/src/sim/units"
import type { Player } from "@/src/sim/player"
import { VIEW_WIDTH, type Outcome, type Who, type World } from "@/src/sim/world"

/** Something to see or hear. The game itself doesn't need it. */
export type GameEvent =
  | Readonly<{
      kind:
        "jump" | "launch" | "land" | "transform" | "revert" | "pull" | "arrive"
      who: Who
    }>
  /** `who` pulled the other one over just in time. */
  | Readonly<{ kind: "clutch"; who: Who }>
  | Readonly<{
      kind:
        | "fire"
        | "block"
        | "crumble"
        | "smash"
        /** A rock is about to fall, and one has broken. */
        | "rumble"
        | "shatter"
      at: Place
    }>
  /** By the letter of the gate, or of several that are the same. */
  | Readonly<{ kind: "open" | "shut"; gate: string }>
  | Readonly<{ kind: "checkpoint" }>
  | (Readonly<{ kind: "lose" }> & Omit<Outcome & { isWon: false }, "isWon">)
  | Readonly<{ kind: "win" }>

const playerEvents = (before: World, after: World, who: Who): GameEvent[] => {
  const from = before.players[who]
  const to = after.players[who]
  const kinds = {
    launch: to.isLaunched && !from.isLaunched,
    jump: to.speedY < 0 && from.speedY >= 0 && !to.isPulled && !to.isLaunched,
    land: to.isGrounded && !from.isGrounded,
    transform: to.form !== null && to.form !== from.form,
    revert: from.form !== null && to.form === null,
    pull: to.isPulled && !from.isPulled,
    arrive: from.isPulled && !to.isPulled,
  }
  return (Object.keys(kinds) as (keyof typeof kinds)[])
    .filter((kind) => kinds[kind])
    .map((kind) => ({ kind, who }))
}

const shotEvents = (before: World, after: World): GameEvent[] => {
  const moved = before.shots.map(({ x, y }) => ({ x: x - SHOT_SPEED, y }))
  const isIn = (shots: readonly Place[], { x, y }: Place) =>
    shots.some((shot) => shot.x === x && shot.y === y)
  const shield = shieldOf(after.players.jacob)
  const fired = after.shots.filter((shot) => !isIn(moved, shot))
  const blocked = moved.filter(
    (shot) =>
      shield && overlaps(boxOfShot(shot), shield) && !isIn(after.shots, shot),
  )
  return [
    ...fired.map((at) => ({ kind: "fire" as const, at })),
    ...blocked.map((at) => ({ kind: "block" as const, at })),
  ]
}

const rockEvents = (level: Level, before: World, after: World): GameEvent[] => {
  const { camera } = after
  const loose = level.rocks.filter(
    (spot) =>
      spot.x > camera &&
      spot.x < camera + VIEW_WIDTH &&
      shakingOf(spot, before.step) === 0 &&
      shakingOf(spot, after.step) > 0,
  )
  const broken = before.rocks.filter(
    ({ x, y }) => !after.rocks.some((rock) => rock.x === x && rock.y > y),
  )
  const roof = roofOf(after.players.jacob)
  const isBlocked = ({ x, y, speedY }: World["rocks"][number]) =>
    roof !== null && overlaps(boxOfRock({ x, y: y + 2 * speedY }), roof)
  return [
    ...loose.map((at) => ({ kind: "rumble" as const, at })),
    ...broken.map(({ x, y }) => ({ kind: "shatter" as const, at: { x, y } })),
    ...broken
      .filter(isBlocked)
      .map(({ x, y }) => ({ kind: "block" as const, at: { x, y } })),
  ]
}

/** Whether a player was about to be lost: over a pit, or almost at the left edge. */
const isInTrouble = (level: Level, player: Player, camera: number) => {
  if (player.x - camera < 1.5 * TILE) return true
  if (player.isGrounded || player.speedY <= 0) return false
  const column = Math.floor(player.x / TILE)
  return !level.rows.some(
    (_, row) => row * TILE >= player.y && isSolid(level, column, row),
  )
}

const clutchEvents = (level: Level, before: World, after: World): GameEvent[] =>
  (["jeff", "jacob"] as const)
    .filter(
      (who) =>
        after.players[who].isPulled &&
        !before.players[who].isPulled &&
        isInTrouble(level, before.players[who], before.camera),
    )
    .map((who) => ({ kind: "clutch", who: who === "jeff" ? "jacob" : "jeff" }))

const blockEvents = (
  level: Level,
  before: World,
  after: World,
): GameEvent[] => {
  const crumbled = after.blocks.crumbs.filter(
    ({ left }, i) => left === 0 && before.blocks.crumbs[i]?.left !== 0,
  )
  const from = before.blocks.openGates
  const to = after.blocks.openGates
  const smashed = findBarriers(level).filter(
    ({ column }) =>
      after.blocks.smashed.includes(column) &&
      !before.blocks.smashed.includes(column),
  )
  const isNew = after.checkpoint !== before.checkpoint
  return [
    ...crumbled.map(({ column, row }) => ({
      kind: "crumble" as const,
      at: { x: (column + 0.5) * TILE, y: (row + 0.5) * TILE },
    })),
    ...smashed.map(({ column, row }) => ({
      kind: "smash" as const,
      at: { x: (column + 0.5) * TILE, y: (row + 0.5) * TILE },
    })),
    ...[...to]
      .filter((gate) => !from.includes(gate))
      .map((gate) => ({ kind: "open" as const, gate })),
    ...[...from]
      .filter((gate) => !to.includes(gate))
      .map((gate) => ({ kind: "shut" as const, gate })),
    ...(isNew ? [{ kind: "checkpoint" as const }] : []),
  ]
}

const endEvents = (before: World, { outcome }: World): GameEvent[] => {
  if (before.outcome || !outcome) return []
  if (outcome.isWon) return [{ kind: "win" }]
  return [{ kind: "lose", who: outcome.who, how: outcome.how }]
}

/** What happened in a step, worked out from the worlds before and after it. */
export const findEvents = (
  level: Level,
  before: World,
  after: World,
): GameEvent[] =>
  before === after
    ? []
    : [
        ...playerEvents(before, after, "jeff"),
        ...playerEvents(before, after, "jacob"),
        ...clutchEvents(level, before, after),
        ...blockEvents(level, before, after),
        ...shotEvents(before, after),
        ...rockEvents(level, before, after),
        ...endEvents(before, after),
      ]
