import type { Graphics } from "pixi.js"
import { isSolid, type Level, type Place } from "@/src/sim/level"
import { PIXEL, TILE } from "@/src/sim/units"
import { noise } from "./noise"
import { COLORS } from "./palette"

const SIDE = TILE / PIXEL
const BLADES_PER_TILE = 4

type Blade = Readonly<{
  x: number
  y: number
  height: number
  color: number
  /** Some of them carry a flower. */
  flower: number | null
}>

/** Every blade in the level, from left to right. */
export const growGrass = (level: Level): readonly Blade[] => {
  const blades: Blade[] = []
  for (let column = 0; column < level.columns; column += 1) {
    level.rows.forEach((_, row) => {
      const isTop =
        row > 0 &&
        isSolid(level, column, row) &&
        !isSolid(level, column, row - 1)
      if (!isTop) return
      for (let i = 0; i < BLADES_PER_TILE; i += 1) {
        const seed = column * BLADES_PER_TILE + i
        const flowers = [COLORS.white, COLORS.voidGlow, COLORS.jeffHat]
        const isFlower = noise(seed, row + 9) > 0.93
        blades.push({
          x: column * SIDE + (i + noise(seed, row)) * (SIDE / BLADES_PER_TILE),
          y: row * SIDE + 2,
          height: (isFlower ? 13 : 5) + noise(seed, row + 5) * 8,
          color: noise(seed, row + 2) > 0.5 ? COLORS.grass : COLORS.grassDark,
          flower: isFlower ? flowers[seed % flowers.length] : null,
        })
      }
    })
  }
  return blades
}

/** It leans in the wind of the void, and away from feet. */
export const drawGrass = (
  graphics: Graphics,
  blades: readonly Blade[],
  view: Readonly<{ left: number; right: number }>,
  feet: readonly Place[],
  time: number,
) => {
  for (const { x, y, height, color, flower } of blades) {
    if (x < view.left || x > view.right) continue
    const pull = Math.max(0, 1 - (x - view.left) / 260)
    let lean = Math.sin(time * 2.2 + x * 0.035) * 2.5 - pull * 9
    for (const foot of feet) {
      const away = x - foot.x / PIXEL
      const isNear = Math.abs(away) < 22 && Math.abs(foot.y / PIXEL - y) < 12
      if (isNear) lean += Math.sign(away || 1) * (22 - Math.abs(away)) * 0.5
    }
    const top = { x: x + lean, y: y - height }
    graphics.poly([x - 2, y, x + 2, y, top.x, top.y]).fill(color)
    if (flower !== null) graphics.circle(top.x, top.y, 3.2).fill(flower)
  }
}
