import { Container, FillGradient, Graphics } from "pixi.js"
import { isSolid, type Level } from "@/src/sim/level"
import { PIXEL, TILE } from "@/src/sim/units"
import { noise } from "./noise"
import { COLORS } from "./palette"

const SIDE = TILE / PIXEL

type Crumb = {
  x: number
  y: number
  speedX: number
  speedY: number
  size: number
  spin: number
  color: number
}

const CRUMBS_PER_SECOND = 26
const EMBERS = 34

export type Atmosphere = Readonly<{
  container: Container
  /** `hunger` goes from 0 to 1 as a player comes close to the void. */
  draw: (camera: number, time: number, delta: number, hunger: number) => void
}>

/** What is in the air: the ground that the void tears off, embers, and darkness. */
export const createAtmosphere = (
  level: Level,
  width: number,
  height: number,
  /** Where in the picture the void ends. */
  edge: number,
): Atmosphere => {
  const container = new Container()
  const air = new Graphics()
  /** A little darker at the top, for the picture to have depth. */
  const darkness = new Graphics().rect(0, 0, width, height * 0.4).fill(
    new FillGradient({
      type: "linear",
      start: { x: 0, y: 0 },
      end: { x: 0, y: 1 },
      textureSpace: "local",
      colorStops: [
        { offset: 0, color: "rgba(18, 6, 31, 0.4)" },
        { offset: 1, color: "rgba(18, 6, 31, 0)" },
      ],
    }),
  )
  const threat = new Graphics().rect(0, 0, 420, height).fill(
    new FillGradient({
      type: "linear",
      start: { x: 0, y: 0 },
      end: { x: 1, y: 0 },
      textureSpace: "local",
      colorStops: [
        { offset: 0, color: "rgba(217, 70, 239, 0.75)" },
        { offset: 1, color: "rgba(217, 70, 239, 0)" },
      ],
    }),
  )
  container.addChild(darkness, air, threat)

  let crumbs: Crumb[] = []
  let due = 0

  /** Tears a piece off some solid tile just in front of the void. */
  const tear = (camera: number) => {
    const x = Math.random() * 70
    const column = Math.floor((camera + x) / SIDE)
    const solid = level.rows.flatMap((_, row) =>
      isSolid(level, column, row) ? [row] : [],
    )
    if (solid.length === 0) return
    const row = solid[Math.floor(Math.random() * solid.length)]
    const isTop = !isSolid(level, column, row - 1)
    crumbs.push({
      x: edge + x,
      y: (row + Math.random() * (isTop ? 0.3 : 1)) * SIDE,
      speedX: 20 + Math.random() * 40,
      speedY: -30 - Math.random() * 90,
      size: 4 + Math.random() * 9,
      spin: Math.random() * 6 - 3,
      color: isTop ? COLORS.grass : COLORS.dirtLight,
    })
  }

  return {
    container,
    draw(camera, time, delta, hunger) {
      air.clear()
      due += delta * CRUMBS_PER_SECOND * (1 + hunger)
      for (; due >= 1; due -= 1) tear(camera)
      crumbs = crumbs.filter(({ x }) => x > edge - 30)
      for (const crumb of crumbs) {
        crumb.speedX -= 420 * delta
        crumb.x += crumb.speedX * delta
        crumb.y += crumb.speedY * delta
        const angle = time * crumb.spin
        const corners = [0, 1, 2, 3].flatMap((i) => {
          const at = angle + (i * Math.PI) / 2
          return [
            crumb.x + Math.cos(at) * crumb.size * 0.7,
            crumb.y + Math.sin(at) * crumb.size * 0.7,
          ]
        })
        air.poly(corners).fill(crumb.color)
      }
      for (let i = 0; i < EMBERS; i += 1) {
        const speed = 18 + noise(i, 1) * 40
        const way = noise(i, 2) * width - time * speed - camera * 0.6
        const x = ((way % width) + width) % width
        const y = noise(i, 3) * height + Math.sin(time * 0.9 + i) * 22
        const glow = 0.35 + 0.35 * Math.sin(time * 2 + i * 2.1)
        air
          .circle(x, y, 4.5)
          .fill({ color: COLORS.shotGlow, alpha: glow * 0.2 })
          .circle(x, y, 1.6)
          .fill({ color: COLORS.sun, alpha: glow })
      }
      threat.x = edge - 12
      threat.alpha = hunger * (0.65 + 0.35 * Math.sin(time * 11))
    },
  }
}
