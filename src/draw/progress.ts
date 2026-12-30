import { Graphics } from "pixi.js"
import type { Level } from "@/src/sim/level"
import { TILE } from "@/src/sim/units"
import type { Both, World } from "@/src/sim/world"
import { COLORS } from "./palette"

const WIDTH = 300

export type Progress = Readonly<{
  graphics: Graphics
  draw: (world: World) => void
}>

/** How far both players and the void have come on the way to the finish. */
export const createProgress = (level: Level): Progress => {
  const graphics = new Graphics()
  const start = level.jeffStart.x
  const length = (level.finish ?? start + 1) - start
  const at = (x: number) =>
    Math.max(0, Math.min(1, (x - start) / length)) * WIDTH
  return {
    graphics,
    draw({ camera, players }) {
      const places: Both<number> = {
        jeff: at(players.jeff.x),
        jacob: at(players.jacob.x),
      }
      graphics
        .clear()
        .roundRect(-5, -5, WIDTH + 10, 10, 5)
        .fill({ color: COLORS.ink, alpha: 0.75 })
        .roundRect(-3, -3, at(camera) + 6, 6, 3)
        .fill(COLORS.voidGlow)
        .rect(WIDTH - 1, -14, 2.5, 18)
        .fill(COLORS.white)
        .poly([WIDTH + 1, -14, WIDTH + 13, -9, WIDTH + 1, -4])
        .fill(COLORS.good)
      for (const { x } of level.checkpoints) {
        graphics
          .circle(at(x), 0, 3.5)
          .fill(x <= camera + 8 * TILE ? COLORS.good : COLORS.metalLight)
      }
      for (const who of ["jeff", "jacob"] as const) {
        graphics
          .circle(places[who], 0, 7)
          .fill(COLORS[who])
          .stroke({ width: 2, color: COLORS.ink })
      }
    },
  }
}
