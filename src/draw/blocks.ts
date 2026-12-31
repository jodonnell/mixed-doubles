import { Graphics } from "pixi.js"
import {
  CRUMBLE_STEPS,
  findBarriers,
  findCrumbly,
  findGates,
  findSwitches,
} from "@/src/sim/blocks"
import type { Level } from "@/src/sim/level"
import { PIXEL, TILE } from "@/src/sim/units"
import type { World } from "@/src/sim/world"
import { noise } from "./noise"
import { COLORS } from "./palette"

const SIDE = TILE / PIXEL

/** A switch and its gates share one, to be seen as a pair. */
const GATE_COLORS: Record<string, number> = {
  a: 0xffdd4a,
  b: 0x5ee0c0,
  c: 0xff7ac8,
}

const drawSlab = (
  graphics: Graphics,
  column: number,
  row: number,
  /** From 1, when it is whole, to 0. */
  strength: number,
  time: number,
) => {
  const shake = strength < 1 ? Math.sin(time * 70 + column) * 2 : 0
  const x = column * SIDE + shake
  const y = row * SIDE + (1 - strength) * 5
  graphics
    .roundRect(x + 1, y, SIDE - 2, 24, 5)
    .fill(COLORS.rock)
    .stroke({ width: 2.5, color: COLORS.ink })
    .roundRect(x + 4, y + 2.5, SIDE - 8, 5, 2.5)
    .fill({ color: COLORS.white, alpha: 0.25 })
  const middle = x + 14 + noise(column, row) * 20
  graphics
    .moveTo(middle, y + 1)
    .lineTo(middle + 5, y + 9)
    .lineTo(middle - 3, y + 14)
    .lineTo(middle + 3, y + 23)
    .stroke({ width: 1.5 + (1 - strength) * 3, color: COLORS.ink })
}

const drawSwitch = (
  graphics: Graphics,
  column: number,
  row: number,
  color: number,
  isHeld: boolean,
  time: number,
) => {
  const x = (column + 0.5) * SIDE
  const floor = (row + 1) * SIDE
  const height = isHeld ? 3 : 9
  graphics
    .ellipse(x, floor - 4, 34, 13)
    .fill({ color, alpha: 0.16 + 0.1 * Math.sin(time * 5) })
    .roundRect(x - 19, floor - height, 38, height + 1, 3)
    .fill(color)
    .stroke({ width: 2.5, color: COLORS.ink })
    .roundRect(x - 24, floor - 3, 48, 6, 3)
    .fill(COLORS.metal)
  if (isHeld) return
  const arrow = floor - 38 + Math.sin(time * 5) * 5
  graphics
    .poly([x - 9, arrow, x + 9, arrow, x, arrow + 11])
    .fill(color)
    .stroke({ width: 2, color: COLORS.ink })
}

const drawGate = (
  graphics: Graphics,
  column: number,
  row: number,
  color: number,
  /** From 0, when it is shut, to 1. */
  openness: number,
  time: number,
) => {
  const x = column * SIDE
  const y = row * SIDE
  graphics
    .rect(x + 3, y, SIDE - 6, SIDE)
    .fill({ color, alpha: 0.05 + (1 - openness) * 0.16 })
  const width = 8 * (1 - openness) + 1
  for (const at of [10, 24, 38]) {
    graphics
      .rect(x + at - width / 2, y, width, SIDE)
      .fill({ color, alpha: 1 - openness * 0.8 })
  }
  if (openness > 0.5) return
  const spark = (time * 70 + row * 20) % SIDE
  graphics
    .rect(x + 5, y + spark, SIDE - 10, 3)
    .fill({ color: COLORS.white, alpha: 0.7 })
}

const drawBarrier = (graphics: Graphics, column: number, row: number) => {
  const x = column * SIDE
  const y = row * SIDE
  graphics
    .rect(x + 2, y, SIDE - 4, SIDE)
    .fill(COLORS.wood)
    .stroke({ width: 2.5, color: COLORS.ink })
    .poly([x + 4, y + 34, x + 34, y + 2, x + 44, y + 2, x + 4, y + 44])
    .fill(COLORS.shot)
    .circle(x + 10, y + 8, 3)
    .circle(x + SIDE - 10, y + SIDE - 8, 3)
    .fill(COLORS.metal)
}

const drawCheckpoint = (
  graphics: Graphics,
  x: number,
  floor: number,
  /** From 0 to 1, as its flag goes up. */
  raised: number,
  time: number,
) => {
  const top = floor - 92
  const flag = floor - 34 - raised * 52
  const wave = Math.sin(time * 6) * 4 * raised
  graphics
    .roundRect(x - 3, top, 6, 92, 3)
    .fill(COLORS.metalLight)
    .circle(x, top, 5)
    .fill(raised > 0 ? COLORS.good : COLORS.metalLight)
    .poly([x + 3, flag, x + 40, flag + 11 + wave, x + 3, flag + 24])
    .fill(raised > 0 ? COLORS.good : COLORS.metalLight)
    .stroke({ width: 2, color: COLORS.ink })
}

/** The parts of the level that change. */
export const createBlocks = (level: Level) => {
  const graphics = new Graphics()
  const crumbly = findCrumbly(level)
  const barriers = findBarriers(level)
  const gates = findGates(level)
  const switches = findSwitches(level)
  const openness = new Map<string, number>()
  const raised = level.checkpoints.map(() => 0)

  return {
    graphics,
    draw({ blocks, checkpoint }: World, time: number, delta: number) {
      graphics.clear()
      for (const { column, row } of crumbly) {
        const crumb = blocks.crumbs.find(
          (each) => each.column === column && each.row === row,
        )
        const strength = crumb ? crumb.left / CRUMBLE_STEPS : 1
        if (strength > 0) drawSlab(graphics, column, row, strength, time)
      }
      for (const { column, row } of barriers) {
        if (!blocks.smashed.includes(column)) drawBarrier(graphics, column, row)
      }
      for (const { column, row, mark } of gates) {
        const wanted = blocks.openGates.includes(mark) ? 1 : 0
        const before = openness.get(mark) ?? 0
        const now = before + (wanted - before) * Math.min(1, delta * 9)
        openness.set(mark, now)
        drawGate(graphics, column, row, GATE_COLORS[mark], now, time)
      }
      for (const { column, row, mark } of switches) {
        const isHeld = blocks.openGates.includes(mark)
        drawSwitch(graphics, column, row, GATE_COLORS[mark], isHeld, time)
      }
      level.checkpoints.forEach(({ x, y }, i) => {
        const isReached = checkpoint !== null && i <= checkpoint
        raised[i] = isReached ? Math.min(1, raised[i] + delta * 3) : 0
        drawCheckpoint(graphics, x / PIXEL, y / PIXEL, raised[i], time)
      })
    },
  }
}
