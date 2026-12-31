import { Container } from "pixi.js"
import { LEVEL_1, LEVEL_2, LEVEL_3 } from "@/src/sim/levels"
import type { Level } from "@/src/sim/level"
import { PIXEL, TILE } from "@/src/sim/units"
import { createLogo } from "./logo"
import { COLORS } from "./palette"
import { board, line } from "./words"

const SIDE = TILE / PIXEL

type Sign = Readonly<{
  /** The columns from the start of its section, and the rows from the top. */
  section: string
  column: number
  row: number
  color: number
  lines: readonly string[]
}>

/** Help at the first of each idea. After that, players are on their own. */
const FIRST: readonly Sign[] = [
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

const SECOND: readonly Sign[] = [
  {
    section: "ladder",
    column: 5.5,
    row: 6,
    color: COLORS.jeff,
    lines: ["Jeff: hold [Q] ladder", "Jacob: hold [↑] climb"],
  },
  {
    section: "ladder",
    column: 14,
    row: 2.9,
    color: COLORS.jacob,
    lines: ["then Jacob: [/]"],
  },
  {
    section: "spring",
    column: 9,
    row: 6,
    color: COLORS.jeff,
    lines: ["Jeff: hold [F] spring", "Jacob: run into it"],
  },
  {
    section: "chasm",
    column: 3.5,
    row: 5,
    color: COLORS.jeff,
    lines: ["Jeff: [F] then [E] to grab on"],
  },
  {
    section: "chasm",
    column: 13,
    row: 5,
    color: COLORS.jacob,
    lines: ["Jacob: hold [,] glide"],
  },
  {
    section: "tower",
    column: 5,
    row: 6,
    color: COLORS.white,
    lines: ["Climb behind the shield"],
  },
]

const THIRD: readonly Sign[] = [
  {
    section: "barrier",
    column: 5,
    row: 6,
    color: COLORS.jacob,
    lines: ["Jacob: hold [.] ball", "Roll far, hit hard"],
  },
  {
    section: "runUp",
    column: 5,
    row: 6,
    color: COLORS.white,
    lines: ["Roll over the bridge"],
  },
  {
    section: "sprint",
    column: 3,
    row: 6,
    color: COLORS.shot,
    lines: ["RUN"],
  },
]

const LEVELS = [
  { ...LEVEL_1, signs: FIRST },
  { ...LEVEL_2, signs: SECOND },
  { ...LEVEL_3, signs: THIRD },
]

export type Signs = Readonly<{
  container: Container
  draw: (time: number) => void
}>

/** The name, the keys and the signs. They are in the level. */
export const createSigns = (level: Level): Signs => {
  const known = LEVELS.find((each) => each.level === level)
  const starts: Record<string, number> = known?.starts ?? {}
  const container = new Container()
  const add = (sign: Container, x: number, y: number) => {
    sign.position.set(x, y)
    container.addChild(sign)
  }

  const logo = createLogo()
  add(logo.container, 480, 58)
  const title = `Level ${LEVELS.findIndex((each) => each === known) + 1}: ${known?.name}`
  add(board([line(title, 19)], COLORS.white), 800, 318)
  const jeff = [
    line("Jeff [A] [D] run [W] jump"),
    line("hold [Q] ladder [S] bridge [F] spring"),
    line("[E] pull Jacob"),
  ]
  const jacob = [
    line("Jacob [←] [→] run [↑] jump"),
    line("hold [↓] shield [,] glider [.] ball"),
    line("[/] pull Jeff"),
  ]
  add(board(jeff, COLORS.jeff), 290, 236)
  add(board(jacob, COLORS.jacob), 670, 236)

  for (const { section, column, row, color, lines } of known?.signs ?? []) {
    const sign = board(
      lines.map((each) => line(each)),
      color,
    )
    add(sign, (starts[section] + column) * SIDE, row * SIDE)
  }
  return { container, draw: logo.draw }
}
