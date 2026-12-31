import { parseLevel } from "@/src/sim/level"
import { PIXEL } from "@/src/sim/units"

const HEIGHT = 11
/** A part of the level. Its first row goes on up to the top of the view. */
export const section = (width: number, ...rows: readonly string[]) => {
  const top = rows[0]
  const picture = [
    ...Array.from({ length: HEIGHT - rows.length }, () => top),
    ...rows,
  ]
  if (picture.some((row) => row.length !== width)) {
    throw new Error(`A section's rows must be ${width} long`)
  }
  return picture
}

type Paces<T> = Record<keyof T, number>

/** How far the view moves in a step, in pixels. Players run at 4. */
export const join = <T extends Record<string, readonly string[]>>(
  name: string,
  sections: T,
  paces: Paces<T>,
  /** Where else the speed changes: how far into which section. */
  races: readonly Readonly<{
    section: keyof T
    column: number
    pace: number
  }>[] = [],
) => {
  const names = Object.keys(sections) as (keyof T)[]
  const starts = {} as Record<keyof T, number>
  let columns = 0
  for (const each of names) {
    starts[each] = columns
    columns += sections[each][0].length
  }
  const scroll = [
    ...names.map((each) => ({ from: starts[each], pace: paces[each] })),
    ...races.map(({ section: each, column, pace }) => ({
      from: starts[each] + column,
      pace,
    })),
  ]
    .sort((a, b) => a.from - b.from)
    .map(({ from, pace }) => ({ from, speed: Math.round(pace * PIXEL) }))
  const rows = Array.from({ length: HEIGHT }, (_, row) =>
    names.map((each) => sections[each][row]).join(""),
  )
  return { name, level: parseLevel(rows, scroll), starts }
}
