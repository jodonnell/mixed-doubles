export type Way = "up" | "down" | "left" | "right"
type Place = Readonly<{
  left: number
  right: number
  top: number
  bottom: number
}>

/** Turns a place, so that the way leads to the right. */
const along = ({ left, right, top, bottom }: Place, way: Way) => {
  switch (way) {
    case "right":
      return { from: left, to: right, low: top, high: bottom }
    case "left":
      return { from: -right, to: -left, low: top, high: bottom }
    case "down":
      return { from: top, to: bottom, low: left, high: right }
    case "up":
      return { from: -bottom, to: -top, low: left, high: right }
  }
}

/** Being off to the side counts more than being far. */
const ASIDE = 3

/**
 * Which of the places is next to one in some way: its index, or null if there is none. Up
 * and down go round from the last to the first.
 */
export const nextInWay = (
  start: Place,
  places: readonly Place[],
  way: Way,
): number | null => {
  const here = along(start, way)
  const middle = (here.low + here.high) / 2
  const others = places.map((place, index) => {
    const there = along(place, way)
    const isOver = there.low < here.high && there.high > here.low
    const aside = Math.abs((there.low + there.high) / 2 - middle)
    const cost = there.from - here.to + aside * (isOver ? 0.1 : ASIDE)
    return { index, cost, from: there.from, isAhead: there.from >= here.to - 1 }
  })
  const ahead = others.filter(({ isAhead }) => isAhead)
  if (ahead.length > 0) {
    return ahead.reduce((best, each) => (each.cost < best.cost ? each : best))
      .index
  }
  if (way === "left" || way === "right" || others.length === 0) return null
  const first = Math.min(...others.map(({ from }) => from))
  return others
    .filter(({ from }) => from <= first + 1)
    .reduce((best, each) => (each.cost < best.cost ? each : best)).index
}
