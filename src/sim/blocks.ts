import { overlaps } from "./box"
import type { Level } from "./level"
import { bodyOf, type Player } from "./player"
import { STEPS_PER_SECOND } from "./pace"
import { TILE } from "./units"

/** A tile that crumbles, once somebody stood on it. */
export type Crumb = Readonly<{
  column: number
  row: number
  /** How many more steps it holds. At 0 it is gone. */
  left: number
}>

/** What has changed about a level's blocks. */
export type Blocks = Readonly<{
  crumbs: readonly Crumb[]
  /** The letters of the gates that are open. */
  openGates: string
}>

export const CRUMBLE_STEPS = 0.9 * STEPS_PER_SECOND
const CRUMBLY = "x"
const SWITCHES = "123456789"
const GATES = "abcdefghi"

type Block = Readonly<{ column: number; row: number; mark: string }>

const findBlocks = (level: Level, marks: string): Block[] =>
  level.rows.flatMap((tiles, row) =>
    [...tiles].flatMap((mark, column) =>
      marks.includes(mark) ? [{ column, row, mark }] : [],
    ),
  )
export const findCrumbly = (level: Level) => findBlocks(level, CRUMBLY)
export const findGates = (level: Level) => findBlocks(level, GATES)
/** A switch has the mark of its gates here. */
export const findSwitches = (level: Level): Block[] =>
  findBlocks(level, SWITCHES).map((block) => ({
    ...block,
    mark: GATES[SWITCHES.indexOf(block.mark)],
  }))

/** The level as it is now: whatever holds is solid, and the rest is open. */
export const groundOf = (
  level: Level,
  { crumbs, openGates }: Blocks,
): Level => {
  const isGone = (column: number, row: number) =>
    crumbs.some(
      (crumb) =>
        crumb.left === 0 && crumb.column === column && crumb.row === row,
    )
  return {
    ...level,
    rows: level.rows.map((tiles, row) =>
      tiles.replace(/[xa-i]/g, (mark, column: number) => {
        const isOpen =
          mark === CRUMBLY ? isGone(column, row) : openGates.includes(mark)
        return isOpen ? "." : "#"
      }),
    ),
  }
}

/** Whether a player stands on a tile, be it with one foot. */
const isOn = (player: Player, column: number, row: number): boolean => {
  const { left, right } = bodyOf(player)
  return (
    player.isGrounded &&
    player.y === row * TILE &&
    right > column * TILE &&
    left < (column + 1) * TILE
  )
}

const isInside = (player: Player, { column, row }: Block): boolean =>
  overlaps(bodyOf(player), {
    left: column * TILE,
    right: (column + 1) * TILE,
    top: row * TILE,
    bottom: (row + 1) * TILE,
  })

const stepCrumbs = (
  level: Level,
  crumbs: readonly Crumb[],
  players: readonly Player[],
): readonly Crumb[] => {
  const older = crumbs.map((crumb) =>
    crumb.left > 0 ? { ...crumb, left: crumb.left - 1 } : crumb,
  )
  const touched = findCrumbly(level).filter(
    ({ column, row }) =>
      players.some((player) => isOn(player, column, row)) &&
      !crumbs.some((crumb) => crumb.column === column && crumb.row === row),
  )
  return [
    ...older,
    ...touched.map(({ column, row }) => ({ column, row, left: CRUMBLE_STEPS })),
  ]
}

/** A gate is open while one of its switches is held, or somebody is in it. */
const stepGates = (
  level: Level,
  openGates: string,
  players: readonly Player[],
): string => {
  const held = findSwitches(level).filter(({ column, row }) =>
    players.some((player) => isOn(player, column, row + 1)),
  )
  const kept = findGates(level).filter(
    (gate) =>
      openGates.includes(gate.mark) &&
      players.some((player) => isInside(player, gate)),
  )
  const marks = new Set([...held, ...kept].map(({ mark }) => mark))
  return [...marks].sort().join("")
}

export const stepBlocks = (
  level: Level,
  { crumbs, openGates }: Blocks,
  players: readonly Player[],
): Blocks => ({
  crumbs: stepCrumbs(level, crumbs, players),
  openGates: stepGates(level, openGates, players),
})
