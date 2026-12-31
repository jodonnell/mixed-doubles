import { TILE } from "./units"

/** A place in the level. Down is positive. */
export type Place = Readonly<{ x: number; y: number }>

/** From which column the view moves how far in a step. The first is from 0. */
export type Scroll = readonly Readonly<{ from: number; speed: number }>[]

export type Level = Readonly<{
  rows: readonly string[]
  columns: number
  /** Where the players' feet are at the start. */
  jeffStart: Place
  jacobStart: Place
  /** They fire to the left. */
  cannons: readonly Place[]
  /** The middle of the lower side of each. */
  spikes: readonly Place[]
  /** Where rocks hang, the same way. They fall again and again. */
  rocks: readonly Place[]
  /** Both start again from the last one that they reached. */
  checkpoints: readonly Place[]
  /** Both players must get past it to win. If it is missing, they can't. */
  finish: number | null
  scroll: Scroll
}>

const SOLID = "#"
const JEFF = "A"
const JACOB = "G"
const FINISH = "F"
const CANNON = "C"
const SPIKES = "^"
const ROCK = "r"
const CHECKPOINT = "K"

/** Every place with a mark, at the middle of its tile's lower side. */
const findAll = (rows: readonly string[], mark: string): Place[] =>
  rows.flatMap((row, rowIndex) =>
    [...row].flatMap((tile, column) =>
      tile === mark
        ? [{ x: column * TILE + TILE / 2, y: (rowIndex + 1) * TILE }]
        : [],
    ),
  )

const findOne = (rows: readonly string[], mark: string): Place => {
  const [place, ...others] = findAll(rows, mark)
  if (!place || others.length > 0) {
    throw new Error(`A level must have one ${mark}`)
  }
  return place
}

/**
 * Reads a level that is drawn in text: `#` is solid, `A` is where Jeff (the
 * Architect) starts and `G` where Jacob (the Guardian) does. `C` is a cannon, `K` a checkpoint
 * and `F` the finish. `x` crumbles, `w` breaks when it is rammed, and `^` are spikes.
 * From `r` rocks fall. `1` is a switch for the gates that are `a`, `2`
 * for `b` and so on. The rest is open.
 */
export const parseLevel = (
  rows: readonly string[],
  scroll: number | Scroll,
): Level => {
  const columns = rows[0]?.length ?? 0
  if (rows.some((row) => row.length !== columns)) {
    throw new Error("A level's rows must be equally long")
  }
  return {
    rows,
    columns,
    jeffStart: findOne(rows, JEFF),
    jacobStart: findOne(rows, JACOB),
    cannons: findAll(rows, CANNON),
    spikes: findAll(rows, SPIKES),
    rocks: findAll(rows, ROCK),
    checkpoints: findAll(rows, CHECKPOINT).sort((a, b) => a.x - b.x),
    finish: findAll(rows, FINISH)[0]?.x ?? null,
    scroll: typeof scroll === "number" ? [{ from: 0, speed: scroll }] : scroll,
  }
}

/** How far the view moves in a step, given a column that is in it. */
export const scrollSpeedAt = ({ scroll }: Level, column: number): number =>
  scroll.findLast(({ from }) => column >= from)?.speed ?? 0

/** Whether a tile is solid. Outside the level, nothing is. */
export const isSolid = (level: Level, column: number, row: number): boolean =>
  level.rows[row]?.[column] === SOLID
