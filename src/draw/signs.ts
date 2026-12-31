import { Container } from "pixi.js"
import { WORLD } from "@/src/sim/levels"
import { COLOSSUS } from "@/src/sim/levels/colossus"
import { HANGING_OUT } from "@/src/sim/levels/hangingOut"
import { HEADS_UP } from "@/src/sim/levels/headsUp"
import { HIGH_ROAD } from "@/src/sim/levels/highRoad"
import { MIND_THE_GAP } from "@/src/sim/levels/mindTheGap"
import { PANIC_MORPH } from "@/src/sim/levels/panicMorph"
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
const GAP_SIGNS: readonly Sign[] = [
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

const HEADS_UP_SIGNS: readonly Sign[] = [
  {
    section: "overhangs",
    column: 2.6,
    row: 6,
    color: COLORS.shot,
    lines: ["Rocks shake", "before they fall"],
  },
  {
    section: "cave",
    column: 0.6,
    row: 6.4,
    color: COLORS.jacob,
    lines: ["Jacob: [↓] is a roof too", "Jeff: stay under it"],
  },
  {
    section: "bridge",
    column: 1.2,
    row: 6.4,
    color: COLORS.jeff,
    lines: ["Rocks can't hurt", "a bridge [S]"],
  },
  {
    section: "cliff",
    column: 4.4,
    row: 5.6,
    color: COLORS.white,
    lines: ["Hop, pull, repeat"],
  },
  {
    section: "split",
    column: 4,
    row: 5,
    color: COLORS.white,
    lines: ["Jeff goes up", "Jacob goes under"],
  },
  {
    section: "gauntlet",
    column: 0.4,
    row: 6,
    color: COLORS.shot,
    lines: ["From above", "AND in front"],
  },
]

const ROAD_SIGNS: readonly Sign[] = [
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

const HANGING_SIGNS: readonly Sign[] = [
  {
    section: "vine",
    column: 4,
    row: 6,
    color: COLORS.jeff,
    lines: ["Jeff: hold [W] to climb", "[D] hops off"],
  },
  {
    section: "vine",
    column: 13.6,
    row: 3,
    color: COLORS.jeff,
    lines: ["then Jeff: [E]"],
  },
  {
    section: "highVine",
    column: 5.4,
    row: 5.4,
    color: COLORS.jacob,
    lines: ["Too high for Jeff?", "Hop on the shield"],
  },
  {
    section: "swing",
    column: 3,
    row: 4.4,
    color: COLORS.jeff,
    lines: ["From vine to vine:", "[D] and hold [W]"],
  },
  {
    section: "tower",
    column: 4,
    row: 6,
    color: COLORS.white,
    lines: ["Ladder, then vine"],
  },
  {
    section: "tower",
    column: 28.6,
    row: 2.2,
    color: COLORS.jacob,
    lines: ["Jacob: jump, hold [,]", "Jeff: [E] to grab on"],
  },
  {
    section: "split",
    column: 3.4,
    row: 5.4,
    color: COLORS.white,
    lines: ["Jeff climbs", "Jacob goes under"],
  },
  {
    section: "ruins",
    column: 3,
    row: 6,
    color: COLORS.shot,
    lines: ["No time to look around"],
  },
]

const PANIC_SIGNS: readonly Sign[] = [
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

const COLOSSUS_SIGNS: readonly Sign[] = [
  {
    section: "fist",
    column: 4,
    row: 3.2,
    color: COLORS.shot,
    lines: [
      "He is behind you, and he is cross.",
      "Get away from the red mark!",
    ],
  },
  {
    section: "fist",
    column: 16,
    row: 3.2,
    color: COLORS.jacob,
    lines: ["or stay under Jacob's shield"],
  },
  {
    section: "tunnel",
    column: 2.5,
    row: 3.4,
    color: COLORS.shot,
    lines: ["In there he throws, from behind"],
  },
  {
    section: "tunnel",
    column: 10,
    row: 5.2,
    color: COLORS.jacob,
    lines: ["Jacob: tap [←] then hold [↓]"],
  },
  {
    section: "tunnel",
    column: 18,
    row: 5.2,
    color: COLORS.jeff,
    lines: ["Jeff: stay ahead of Jacob"],
  },
  {
    section: "pillar",
    column: 4,
    row: 3.2,
    color: COLORS.sun,
    lines: ["Bring the ruins down on him!"],
  },
  {
    section: "tower",
    column: 4,
    row: 4,
    color: COLORS.jeff,
    lines: ["Jeff: ladder [Q]"],
  },
  {
    section: "tower",
    column: 24.5,
    row: 4.6,
    color: COLORS.sun,
    lines: ["The switch drops them on him"],
  },
  {
    section: "hail",
    column: 4,
    row: 4.4,
    color: COLORS.jacob,
    lines: ["Fists AND rocks?", "Stay under the shield"],
  },
  {
    section: "chasm",
    column: 3,
    row: 4,
    color: COLORS.sun,
    lines: ["He can't fly. Can you?"],
  },
]

const SIGNS = new Map<Level, readonly Sign[]>([
  [MIND_THE_GAP.level, GAP_SIGNS],
  [HEADS_UP.level, HEADS_UP_SIGNS],
  [HIGH_ROAD.level, ROAD_SIGNS],
  [HANGING_OUT.level, HANGING_SIGNS],
  [PANIC_MORPH.level, PANIC_SIGNS],
  [COLOSSUS.level, COLOSSUS_SIGNS],
])

export type Signs = Readonly<{
  container: Container
  /** Shows them, as the view has moved on by so many pixels. */
  draw: (time: number, camera: number) => void
}>

/** How far into the view the Colossus hides a sign, and over what distance it fades. */
const HIDDEN_AT = 260
const FADES_OVER = 90

/** The name, the keys and the signs. They are in the level. */
export const createSigns = (level: Level): Signs => {
  const known = WORLD.find((each) => each.level === level)
  const starts: Record<string, number> = known?.starts ?? {}
  const container = new Container()
  const add = (sign: Container, x: number, y: number) => {
    sign.position.set(x, y)
    container.addChild(sign)
  }

  const logo = createLogo()
  // The Colossus stands in front of all this, and whoever has got to him knows it.
  const hasRoom = level.chaseEnd === null
  if (hasRoom) add(logo.container, 480, 58)
  const title = `Level ${WORLD.findIndex((each) => each === known) + 1}: ${known?.name}`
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
  if (hasRoom) {
    add(board(jeff, COLORS.jeff), 290, 236)
    add(board(jacob, COLORS.jacob), 670, 236)
  }

  for (const { section, column, row, color, lines } of SIGNS.get(level) ?? []) {
    const sign = board(
      lines.map((each) => line(each)),
      color,
    )
    add(sign, (starts[section] + column) * SIDE, row * SIDE)
  }
  return {
    container,
    draw: (time, camera) => {
      logo.draw(time)
      // They would be written on his face.
      if (hasRoom) return
      for (const sign of container.children) {
        const left = sign.x - sign.width / 2 - camera
        sign.alpha = Math.max(
          0,
          Math.min(1, (left - HIDDEN_AT) / FADES_OVER + 1),
        )
      }
    },
  }
}
