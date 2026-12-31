import { FillGradient, Graphics } from "pixi.js"
import { isSolid, type Level } from "@/src/sim/level"
import { PIXEL, TILE } from "@/src/sim/units"
import { noise } from "./noise"
import { COLORS } from "./palette"

const SIDE = TILE / PIXEL

const drawDirt = (graphics: Graphics, column: number, row: number) => {
  const x = column * SIDE
  const y = row * SIDE
  // A little too big, so that no gap shows between two of them
  graphics.rect(x, y, SIDE + 0.5, SIDE + 0.5).fill(COLORS.dirt)
  for (let i = 0; i < 2; i += 1) {
    const seed = column * 7 + i
    const color = noise(seed, row) > 0.5 ? COLORS.dirtDark : COLORS.dirtLight
    graphics
      .roundRect(
        x + 4 + noise(seed, row + 0.3) * 26,
        y + 14 + noise(seed, row + 0.6) * 24,
        6 + noise(seed, row + 0.9) * 10,
        5,
        2.5,
      )
      .fill(color)
  }
}

/** How many tiles it is to the open, up or down, and at most `most`. */
const depthOf = (level: Level, column: number, row: number, most: number) => {
  for (let depth = 0; depth < most; depth += 1) {
    const isOpen = [row - depth - 1, row + depth + 1].some(
      (each) =>
        each >= 0 && each < level.rows.length && !isSolid(level, column, each),
    )
    if (isOpen) return depth
  }
  return most
}

/** The deeper it is, the darker. */
const drawShade = (
  graphics: Graphics,
  column: number,
  row: number,
  depth: number,
) =>
  graphics
    .rect(column * SIDE, row * SIDE, SIDE, SIDE)
    .fill({ color: COLORS.ink, alpha: depth * 0.13 })

/** Grass on what can be stood on. Its top is where feet are. */
const drawGrass = (graphics: Graphics, column: number, row: number) => {
  const x = column * SIDE
  const y = row * SIDE
  graphics.rect(x, y, SIDE + 0.5, 9).fill(COLORS.grassDark)
  for (let i = 0; i < 4; i += 1) {
    const length = 7 + noise(column * 4 + i, row) * 8
    graphics
      .roundRect(x + i * 12, y + 2, 12.5, length + 3, 5)
      .fill(COLORS.grassDark)
      .roundRect(x + i * 12, y, 12.5, length, 5)
      .fill(COLORS.grass)
  }
}

/** The lower side of a ceiling, with roots. */
const drawRoots = (graphics: Graphics, column: number, row: number) => {
  const x = column * SIDE
  const y = (row + 1) * SIDE
  graphics.rect(x, y - 6, SIDE + 0.5, 6).fill(COLORS.dirtDark)
  for (let i = 0; i < 3; i += 1) {
    const at = x + 6 + i * 15
    const length = 3 + noise(column * 3 + i, row) * 9
    graphics
      .poly([at, y - 1, at + 7, y - 1, at + 3.5, y + length])
      .fill(COLORS.dirtDark)
  }
}

/** It glows out of the pits. */
const drawDepths = (graphics: Graphics, width: number, height: number) => {
  const gradient = new FillGradient({
    type: "linear",
    start: { x: 0, y: 0 },
    end: { x: 0, y: 1 },
    textureSpace: "local",
    colorStops: [
      { offset: 0, color: "rgba(217, 70, 239, 0)" },
      { offset: 1, color: "rgba(217, 70, 239, 0.75)" },
    ],
  })
  graphics.rect(0, height - 2.2 * SIDE, width, 2.2 * SIDE).fill(gradient)
}

/** The ground, which never changes. */
export const drawTerrain = (level: Level): Graphics => {
  const graphics = new Graphics()
  const rows = level.rows.length
  drawDepths(graphics, level.columns * SIDE, rows * SIDE)
  const forEachSolid = (draw: (column: number, row: number) => void) => {
    for (let row = 0; row < rows; row += 1) {
      for (let column = 0; column < level.columns; column += 1) {
        if (isSolid(level, column, row)) draw(column, row)
      }
    }
  }
  forEachSolid((column, row) => drawDirt(graphics, column, row))
  forEachSolid((column, row) =>
    drawShade(graphics, column, row, depthOf(level, column, row, 5)),
  )
  forEachSolid((column, row) => {
    if (row > 0 && !isSolid(level, column, row - 1)) {
      drawGrass(graphics, column, row)
    }
    if (row < rows - 1 && !isSolid(level, column, row + 1)) {
      drawRoots(graphics, column, row)
    }
  })
  return graphics
}

const LANTERN_EVERY = 5

/** The open rows from the ceiling down to the first floor. */
const openBelowCeiling = (level: Level, column: number): number[] => {
  const rows = level.rows.map((_, row) => row)
  const ceiling = rows.filter((row) => !isSolid(level, column, row))
  return ceiling.filter((row, i) => row === ceiling[0] + i)
}

/** The inside of tunnels: a wall at the back, and lanterns from the ceiling. */
export const drawTunnels = (level: Level): Graphics => {
  const graphics = new Graphics()
  const wall = (column: number, row: number) =>
    graphics
      .rect(column * SIDE, row * SIDE, SIDE + 0.5, SIDE + 0.5)
      .fill({ color: COLORS.void, alpha: 0.62 })
  const tunnels = Array.from({ length: level.columns }, (_, column) => ({
    column,
    rows: openBelowCeiling(level, column),
  })).filter(({ column }) => isSolid(level, column, 0))
  for (const { column, rows } of tunnels) {
    rows.forEach((row) => wall(column, row))
  }
  for (const { column, rows } of tunnels) {
    const isTaken = level.rocks.some(({ x }) => Math.floor(x / TILE) === column)
    const isWide = [column - 1, column + 1].every((each) =>
      isSolid(level, each, 0),
    )
    if (column % LANTERN_EVERY !== 2 || isTaken || !isWide) continue
    const x = (column + 0.5) * SIDE
    const y = rows[0] * SIDE
    for (const [radius, alpha] of [
      [92, 0.07],
      [58, 0.1],
      [30, 0.2],
    ]) {
      graphics.circle(x, y + 22, radius).fill({ color: COLORS.shotGlow, alpha })
    }
    graphics
      .rect(x - 1, y, 2, 14)
      .fill(COLORS.metalLight)
      .roundRect(x - 6, y + 13, 12, 16, 4)
      .fill(COLORS.sun)
      .stroke({ width: 2, color: COLORS.ink })
  }
  return graphics
}
