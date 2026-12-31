import { overlaps, type Box } from "./box"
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
  /** The columns whose barriers Jacob has smashed. */
  smashed: readonly number[]
}>

export const CRUMBLE_STEPS = 0.9 * STEPS_PER_SECOND
const CRUMBLY = "x"
const BARRIER = "w"
const SWITCHES = "123456789"
const GATES = "abcdefghi"

type Block = Readonly<{ column: number; row: number; mark: string }>

/** A level never changes, so each kind of block is looked for only once. */
const found = new WeakMap<Level, Map<string, readonly Block[]>>()

const findBlocks = (level: Level, marks: string): readonly Block[] => {
  const known = found.get(level) ?? new Map<string, readonly Block[]>()
  found.set(level, known)
  const before = known.get(marks)
  if (before) return before
  const blocks = level.rows.flatMap((tiles, row) =>
    [...tiles].flatMap((mark, column) =>
      marks.includes(mark) ? [{ column, row, mark }] : [],
    ),
  )
  known.set(marks, blocks)
  return blocks
}
export const findCrumbly = (level: Level) => findBlocks(level, CRUMBLY)
export const findGates = (level: Level) => findBlocks(level, GATES)
export const findBarriers = (level: Level) => findBlocks(level, BARRIER)
/** A switch has the mark of its gates here. */
export const findSwitches = (level: Level): Block[] =>
  findBlocks(level, SWITCHES).map((block) => ({
    ...block,
    mark: GATES[SWITCHES.indexOf(block.mark)],
  }))

/** The last ground of each level, and what was open in it. It seldom changes. */
const grounds = new WeakMap<Level, { open: string; ground: Level }>()

/** The level as it is now: whatever holds is solid, and the rest is open. */
export const groundOf = (
  level: Level,
  { crumbs, openGates, smashed }: Blocks,
): Level => {
  const gone = crumbs.filter(({ left }) => left === 0)
  const places = gone.map(({ column, row }) => `${column},${row}`)
  const open = [places.join(" "), openGates, smashed.join(" ")].join("/")
  const last = grounds.get(level)
  if (last?.open === open) return last.ground
  const isOpen = (mark: string, column: number, row: number) => {
    if (mark === CRUMBLY) return places.includes(`${column},${row}`)
    if (mark === BARRIER) return smashed.includes(column)
    return openGates.includes(mark)
  }
  const ground = {
    ...level,
    rows: level.rows.map((tiles, row) =>
      tiles.replace(/[xwa-i]/g, (mark, column: number) =>
        isOpen(mark, column, row) ? "." : "#",
      ),
    ),
  }
  grounds.set(level, { open, ground })
  return ground
}

const boxOf = (column: number, row: number): Box => ({
  left: column * TILE,
  right: (column + 1) * TILE,
  top: row * TILE,
  bottom: (row + 1) * TILE,
})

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
  overlaps(bodyOf(player), boxOf(column, row))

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

/** What a box runs into breaks, from top to bottom. */
export const smashBlocks = (level: Level, blocks: Blocks, by: Box): Blocks => {
  const hit = findBarriers(level)
    .filter(
      ({ column, row }) =>
        !blocks.smashed.includes(column) && overlaps(by, boxOf(column, row)),
    )
    .map(({ column }) => column)
  if (hit.length === 0) return blocks
  return { ...blocks, smashed: [...blocks.smashed, ...new Set(hit)] }
}

export const stepBlocks = (
  level: Level,
  { crumbs, openGates, smashed }: Blocks,
  players: readonly Player[],
): Blocks => ({
  crumbs: stepCrumbs(level, crumbs, players),
  openGates: stepGates(level, openGates, players),
  smashed,
})
