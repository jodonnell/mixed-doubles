import { Container } from "pixi.js"
import { isSolid, type Level } from "@/src/sim/level"
import { PIXEL, TILE } from "@/src/sim/units"
import { COLORS } from "./palette"
import { createLogo } from "./logo"
import { board, line } from "./words"

const SIDE = TILE / PIXEL
/** From how many tiles a pit takes a bridge. */
const WIDE_PIT = 5

/** The first pit that is too wide to jump, from its left to its right side. */
const findWidePit = (level: Level): { left: number; right: number } | null => {
  let first = 0
  for (let column = 0; column < level.columns; column += 1) {
    if (!isSolid(level, column, level.rows.length - 1)) continue
    if (column - first >= WIDE_PIT) {
      return { left: first * SIDE, right: column * SIDE }
    }
    first = column + 1
  }
  return null
}

export type Signs = Readonly<{
  container: Container
  draw: (time: number) => void
}>

/** The name, the keys, and help at the first of each obstacle. They are in the level. */
export const createSigns = (level: Level): Signs => {
  const signs = new Container()
  const add = (sign: Container, x: number, y: number) => {
    sign.position.set(x, y)
    signs.addChild(sign)
  }

  const logo = createLogo()
  add(logo.container, 480, 58)
  const jeff = board(
    [line("Jeff [A] [D] run [W] jump"), line("hold [S] bridge [E] pull Jacob")],
    COLORS.jeff,
  )
  const jacob = board(
    [line("Jacob [←] [→] run [↑] jump"), line("hold [↓] shield [/] pull Jeff")],
    COLORS.jacob,
  )
  add(jeff, 310, 200)
  add(jacob, 650, 200)

  const pit = findWidePit(level)
  if (pit) {
    add(board([line("Jeff: hold [S]")], COLORS.jeff), pit.left - 40, 270)
    add(board([line("then Jacob: [/]")], COLORS.jacob), pit.right + 60, 270)
  }
  const [cannon] = level.cannons
  if (cannon) {
    const sign = board([line("Jacob: hold [↓]")], COLORS.jacob)
    add(sign, cannon.x / PIXEL - 7 * SIDE, 270)
  }
  return { container: signs, draw: logo.draw }
}
