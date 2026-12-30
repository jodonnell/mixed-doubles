import { Container } from "pixi.js"
import { FIRST_LEVEL_SECTIONS as SECTIONS } from "@/src/sim/firstLevel"
import { PIXEL, TILE } from "@/src/sim/units"
import { createLogo } from "./logo"
import { COLORS } from "./palette"
import { board, line } from "./words"

const SIDE = TILE / PIXEL

type Sign = Readonly<{
  /** The columns from the start of its section, and the rows from the top. */
  section: keyof typeof SECTIONS
  column: number
  row: number
  color: number
  lines: readonly string[]
}>

/** Help at the first of each idea. After that, players are on their own. */
const SIGNS: readonly Sign[] = [
  {
    section: "bridge",
    column: 3.5,
    row: 5.6,
    color: COLORS.jeff,
    lines: ["Jeff: hold [S]"],
  },
  {
    section: "bridge",
    column: 11.5,
    row: 5.6,
    color: COLORS.jacob,
    lines: ["then Jacob: [/]"],
  },
  {
    section: "step",
    column: 5,
    row: 5,
    color: COLORS.jacob,
    lines: ["Jacob: hold [↓]", "Jeff: hop on him"],
  },
  {
    section: "step",
    column: 11,
    row: 4,
    color: COLORS.jeff,
    lines: ["then Jeff: [E]"],
  },
  {
    section: "crumbling",
    column: 2,
    row: 3.4,
    color: COLORS.shot,
    lines: ["Stay close. Don't stop."],
  },
  {
    section: "tunnel",
    column: 8,
    row: 5,
    color: COLORS.jacob,
    lines: ["Jacob: hold [↓]", "Jeff: stay behind"],
  },
  {
    section: "gate",
    column: 4,
    row: 6,
    color: COLORS.jeffHat,
    lines: ["One stands here"],
  },
  {
    section: "gate",
    column: 15.5,
    row: 6,
    color: COLORS.jeffHat,
    lines: ["then pull them", "through"],
  },
  {
    section: "split",
    column: 4.5,
    row: 5,
    color: COLORS.white,
    lines: ["Jeff goes up", "Jacob goes under"],
  },
]

export type Signs = Readonly<{
  container: Container
  draw: (time: number) => void
}>

/** The name, the keys and the signs. They are in the level. */
export const createSigns = (): Signs => {
  const container = new Container()
  const add = (sign: Container, x: number, y: number) => {
    sign.position.set(x, y)
    container.addChild(sign)
  }

  const logo = createLogo()
  add(logo.container, 480, 58)
  const jeff = [
    line("Jeff [A] [D] run [W] jump"),
    line("hold [S] bridge [E] pull Jacob"),
  ]
  const jacob = [
    line("Jacob [←] [→] run [↑] jump"),
    line("hold [↓] shield [/] pull Jeff"),
  ]
  add(board(jeff, COLORS.jeff), 310, 200)
  add(board(jacob, COLORS.jacob), 650, 200)

  for (const { section, column, row, color, lines } of SIGNS) {
    const sign = board(
      lines.map((each) => line(each)),
      color,
    )
    add(sign, (SECTIONS[section] + column) * SIDE, row * SIDE)
  }
  return { container, draw: logo.draw }
}
