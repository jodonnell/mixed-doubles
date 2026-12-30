import { overlaps } from "@/src/sim/box"
import type { Place } from "@/src/sim/level"
import { shieldOf } from "@/src/sim/shield"
import { boxOfShot, SHOT_SPEED } from "@/src/sim/shots"
import type { Outcome, Who, World } from "@/src/sim/world"

/** Something to see or hear. The game itself doesn't need it. */
export type GameEvent =
  | Readonly<{
      kind: "jump" | "land" | "transform" | "revert" | "pull" | "arrive"
      who: Who
    }>
  | Readonly<{ kind: "fire" | "block"; at: Place }>
  | (Readonly<{ kind: "lose" }> & Omit<Outcome & { isWon: false }, "isWon">)
  | Readonly<{ kind: "win" }>

const playerEvents = (before: World, after: World, who: Who): GameEvent[] => {
  const from = before.players[who]
  const to = after.players[who]
  const kinds = {
    jump: to.speedY < 0 && from.speedY >= 0 && !to.isPulled,
    land: to.isGrounded && !from.isGrounded,
    transform: to.isTransformed && !from.isTransformed,
    revert: from.isTransformed && !to.isTransformed,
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

const endEvents = (before: World, { outcome }: World): GameEvent[] => {
  if (before.outcome || !outcome) return []
  if (outcome.isWon) return [{ kind: "win" }]
  return [{ kind: "lose", who: outcome.who, how: outcome.how }]
}

/** What happened in a step, worked out from the worlds before and after it. */
export const findEvents = (before: World, after: World): GameEvent[] =>
  before === after
    ? []
    : [
        ...playerEvents(before, after, "jeff"),
        ...playerEvents(before, after, "jacob"),
        ...shotEvents(before, after),
        ...endEvents(before, after),
      ]
