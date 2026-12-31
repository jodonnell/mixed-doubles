import { expect, it } from "vitest"
import { nextInWay, type Way } from "@/src/draw/focus"

/** Names in a picture, each of them as wide as it is written. */
const picture = (rows: readonly string[]) => {
  const items = rows.flatMap((row, y) =>
    [...row.matchAll(/\w+/g)].map(({ 0: name, index }) => ({
      name,
      place: {
        left: index * 10,
        right: (index + name.length) * 10,
        top: y * 40,
        bottom: y * 40 + 30,
      },
    })),
  )
  return (from: string, way: Way) => {
    const start = items.find(({ name }) => name === from)
    if (!start) throw new Error(`No ${from}`)
    const places = items.map(({ place }) => place)
    const next = nextInWay(start.place, places, way)
    return next === null ? null : items[next].name
  }
}

const go = picture([
  "aaa bbb ccc",
  "ddd eee fff",
  "           ",
  "back       ",
  "           ",
])

it("goes to the one beside it, and no further", () => {
  expect(go("aaa", "right")).toBe("bbb")
  expect(go("bbb", "left")).toBe("aaa")
  expect(go("ccc", "right")).toBeNull()
})

it("goes to the one below or above it", () => {
  expect(go("bbb", "down")).toBe("eee")
  expect(go("fff", "up")).toBe("ccc")
})

it("finds one that is off to the side, if there is nothing else", () => {
  expect(go("fff", "down")).toBe("back")
  expect(go("back", "up")).toBe("ddd")
})

it("goes round from the last to the first, and back", () => {
  expect(go("back", "down")).toBe("aaa")
  expect(go("ccc", "up")).toBe("back")
})

it("stays where it is if it is alone", () => {
  expect(picture(["one"])("one", "right")).toBeNull()
  expect(picture(["one"])("one", "down")).toBe("one")
})
