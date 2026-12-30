import { Container, Graphics, Text } from "pixi.js"
import { COLORS } from "./palette"

export const FONT = "OpenSans Medium"

export const words = (
  text: string,
  fontSize: number,
  fill: number = COLORS.white,
  outline = 0,
): Text =>
  new Text({
    text,
    style: {
      fontFamily: FONT,
      fontSize,
      fill,
      align: "center",
      ...(outline > 0 && {
        stroke: { color: COLORS.ink, width: outline, join: "round" },
      }),
    },
    resolution: 2 * window.devicePixelRatio,
  })

const keyCap = (label: string): Container => {
  const key = new Container()
  const letter = words(label, 17, COLORS.ink)
  const width = Math.max(28, letter.width + 14)
  letter.anchor.set(0.5)
  letter.position.set(width / 2, 13)
  key.addChild(
    new Graphics()
      .roundRect(0, 0, width, 31, 7)
      .fill(COLORS.metalLight)
      .roundRect(0, 0, width, 27, 7)
      .fill(COLORS.white),
    letter,
  )
  return key
}

/** A line of words in which `[S]` is a key. */
export const line = (content: string, fontSize = 17): Container => {
  const row = new Container()
  let x = 0
  for (const part of content.split(/(\[[^\]]+\])/)) {
    if (part.trim() === "") continue
    const isKey = part.startsWith("[")
    const item = isKey
      ? keyCap(part.slice(1, -1))
      : words(part.trim(), fontSize)
    item.x = x
    item.y = isKey ? 0 : 14 - item.height / 2
    row.addChild(item)
    x += item.width + 7
  }
  return row
}

/** Lines on a dark board. It stands on the middle of its lower side. */
export const board = (
  lines: readonly Container[],
  border: number,
): Container => {
  const container = new Container()
  const width = Math.max(...lines.map((each) => each.width)) + 32
  const height = lines.length * 38 + 18
  container.addChild(
    new Graphics()
      .roundRect(0, 0, width, height, 12)
      .fill({ color: COLORS.ink, alpha: 0.82 })
      .stroke({ width: 3, color: border }),
  )
  lines.forEach((each, i) => {
    each.position.set((width - each.width) / 2, 12 + i * 38)
    container.addChild(each)
  })
  container.pivot.set(width / 2, height)
  return container
}
