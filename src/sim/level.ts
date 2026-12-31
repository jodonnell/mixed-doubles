import { TILE } from "./units"

/** A place in the level. Down is positive. */
export type Place = Readonly<{ x: number; y: number }>

/** It hangs from its top, in the middle of its tiles. */
export type Vine = Readonly<{ x: number; top: number; bottom: number }>

/** Where the Colossus strikes, or along which floor he throws. */
export type Target = Readonly<{ kind: "fist" | "throw"; at: Place }>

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
  /** What Jeff can climb. */
  vines: readonly Vine[]
  targets: readonly Target[]
  /** Where the Colossus can't follow any more. Where there is none, it is missing. */
  chaseEnd: number | null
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
const VINE = "v"
const FIST = "!"
const THROW = ">"
const CHASE_END = "E"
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

/** Tiles with a vine, one above the other, are one of it. */
const findVines = (rows: readonly string[]): Vine[] => {
  const isTop = ({ x, y }: Place) =>
    rows[y / TILE - 2]?.[Math.floor(x / TILE)] !== VINE
  return findAll(rows, VINE)
    .filter(isTop)
    .map(({ x, y }) => {
      const column = Math.floor(x / TILE)
      const first = y / TILE - 1
      const length = rows.slice(first).findIndex((row) => row[column] !== VINE)
      const last = length < 0 ? rows.length : first + length
      return { x, top: first * TILE, bottom: last * TILE }
    })
}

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
 * From `r` rocks fall, and `v` is a vine. In the level of
 * the Colossus, he strikes at `!`, throws along the floor of `>`, and falls at `E`. `1` is a switch for the gates that are `a`, `2`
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
    vines: findVines(rows),
    targets: [
      ...findAll(rows, FIST).map((at) => ({ kind: "fist" as const, at })),
      ...findAll(rows, THROW).map((at) => ({ kind: "throw" as const, at })),
    ],
    chaseEnd: findAll(rows, CHASE_END)[0]?.x ?? null,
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
