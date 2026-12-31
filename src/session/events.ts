import { findBarriers } from "@/src/sim/blocks"
import { FIST_LANDS_AT, THROWS_AT } from "@/src/sim/colossus"
import { overlaps } from "@/src/sim/box"
import { isSolid, type Level, type Place } from "@/src/sim/level"
import { boxOfRock, shakingOf } from "@/src/sim/rocks"
import { roofOf, shieldOf } from "@/src/sim/shield"
import { boxOfShot, type Shot } from "@/src/sim/shots"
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
  /** The Colossus picks a target, strikes the ground, and throws. */
  | Readonly<{ kind: "aim"; by: "fist" | "throw"; at: Place }>
  | Readonly<{ kind: "slam" | "throw"; at: Place }>
  /** The ruins come down on him, for the first time or a later one. */
  | Readonly<{ kind: "ruin"; count: number }>
  | Readonly<{ kind: "plunge" }>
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
  const moved = before.shots.map((shot) => ({
    ...shot,
    x: shot.x + shot.speedX,
  }))
  const isIn = (shots: readonly Place[], { x, y }: Place) =>
    shots.some((shot) => shot.x === x && shot.y === y)
  const shield = shieldOf(after.players.jacob)
  // What the Colossus throws has an event of its own.
  const fired = after.shots.filter(
    (shot) => shot.speedX < 0 && !isIn(moved, shot),
  )
  /** What he threw breaks, unless it only leaves the view. */
  const broken = moved.filter(
    (shot: Shot) =>
      shot.speedX > 0 &&
      shot.x < after.camera + VIEW_WIDTH &&
      !isIn(after.shots, shot),
  )
  const blocked = moved.filter(
    (shot) =>
      shield && overlaps(boxOfShot(shot), shield) && !isIn(after.shots, shot),
  )
  return [
    ...fired.map(({ x, y }) => ({ kind: "fire" as const, at: { x, y } })),
    ...blocked.map(({ x, y }) => ({ kind: "block" as const, at: { x, y } })),
    ...broken.map(({ x, y }) => ({ kind: "shatter" as const, at: { x, y } })),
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

const colossusEvents = (before: World, after: World): GameEvent[] => {
  const [from, to] = [before.colossus, after.colossus]
  if (!from || !to) return []
  const { attack } = to
  if (from.fallenAt === null && to.fallenAt !== null) {
    return [{ kind: "plunge" }]
  }
  if (to.hits.length > from.hits.length) {
    return [{ kind: "ruin", count: to.hits.length }]
  }
  if (from.attack && !attack && to.dazed > 0) {
    return [{ kind: "block", at: from.attack.at }]
  }
  if (!attack) return []
  const { kind, at, since } = attack
  if (since === 0) return [{ kind: "aim", by: kind, at }]
  if (kind === "fist" && since === FIST_LANDS_AT) return [{ kind: "slam", at }]
  if (kind === "throw" && since === THROWS_AT) return [{ kind: "throw", at }]
  return []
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
        ...colossusEvents(before, after),
        ...endEvents(before, after),
      ]
