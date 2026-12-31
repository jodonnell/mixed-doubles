import type { Graphics } from "pixi.js"
import { ROCK_STEPS, shakingOf, sinceFall } from "@/src/sim/rocks"
import { isSolid, type Level, type Place } from "@/src/sim/level"
import type { Player } from "@/src/sim/player"
import { PIXEL, TILE } from "@/src/sim/units"
import { noise } from "./noise"
import { COLORS } from "./palette"

/** `recoil` goes from 1, as it fires, to 0. */
export const drawCannon = (
  graphics: Graphics,
  x: number,
  floor: number,
  recoil: number,
) => {
  const middle = floor - 40
  const back = recoil * 12
  graphics
    .poly([x - 4, floor, x + 34, floor, x + 24, middle, x + 4, middle])
    .fill(COLORS.metal)
    .roundRect(x - 18 + back, middle - 24, 52, 48, 16)
    .fill(COLORS.metal)
    .roundRect(x - 24 + back, middle - 28, 16, 56, 6)
    .fill(COLORS.metalLight)
    .circle(x + 18 + back, middle, 8)
    .fill(COLORS.metalLight)
  if (recoil > 0) {
    graphics
      .circle(x - 26, middle, 26 * recoil)
      .fill({ color: COLORS.shotGlow, alpha: recoil * 0.8 })
  }
}

/** A ball that looks as if it means it. */
export const drawShot = (
  graphics: Graphics,
  x: number,
  y: number,
  time: number,
) => {
  for (let i = 3; i > 0; i -= 1) {
    const wobble = Math.sin(time * 30 + i * 2) * 3
    graphics
      .circle(x + i * 11, y + wobble, 19 - i * 4)
      .fill({ color: COLORS.shotGlow, alpha: 0.55 - i * 0.12 })
  }
  graphics
    .circle(x, y, 20)
    .fill(COLORS.shot)
    .stroke({ width: 3, color: COLORS.ink })
    .circle(x - 9, y - 1, 5)
    .fill(COLORS.white)
    .circle(x + 4, y - 1, 5)
    .fill(COLORS.white)
    .circle(x - 11, y, 2.4)
    .fill(COLORS.ink)
    .circle(x + 2, y, 2.4)
    .fill(COLORS.ink)
    .moveTo(x - 17, y - 10)
    .lineTo(x - 5, y - 5)
    .moveTo(x + 11, y - 10)
    .lineTo(x + 0, y - 5)
    .stroke({ width: 3.5, color: COLORS.ink, cap: "round" })
}

/** A chequered flag that waves over the finish. */
export const drawFinish = (graphics: Graphics, level: Level, time: number) => {
  if (level.finish === null) return
  const x = level.finish / PIXEL
  const floor = level.jeffStart.y / PIXEL
  const top = floor - 210
  graphics
    .roundRect(x - 4, top, 8, 210, 4)
    .fill(COLORS.white)
    .circle(x, top, 9)
    .fill(COLORS.jeffHat)
  const size = 16
  const wave = (column: number) =>
    Math.sin(time * 5 - column * 0.8) * column * 1.1
  for (let column = 0; column < 7; column += 1) {
    for (let row = 0; row < 4; row += 1) {
      const left = x + 4 + column * size
      const y = top + 10 + row * size
      const from = wave(column)
      const to = wave(column + 1)
      graphics
        .poly([
          left,
          y + from,
          left + size + 0.5,
          y + to,
          left + size + 0.5,
          y + to + size,
          left,
          y + from + size,
        ])
        .fill((column + row) % 2 === 0 ? COLORS.white : COLORS.ink)
    }
  }
}

/**
 * What eats the world from the left. Its edge is where players are lost, and
 * `hunger` goes from 0 to 1 as one comes close.
 */
export const drawVoid = (
  graphics: Graphics,
  edge: number,
  height: number,
  time: number,
  hunger: number,
) => {
  const layers = [
    { reach: 16, color: COLORS.voidGlow, alpha: 0.35 },
    { reach: 8, color: COLORS.voidGlow, alpha: 0.9 },
    { reach: 1, color: COLORS.void, alpha: 1 },
  ]
  for (const { reach, color, alpha } of layers) {
    graphics.moveTo(0, 0)
    for (let y = 0; y <= height + 12; y += 12) {
      const wave =
        Math.sin(y / 34 + time * 3.2) * 6 + Math.sin(y / 15 - time * 5) * 3
      graphics.lineTo(edge - 8 + reach + wave * (1 + hunger), y)
    }
    graphics
      .lineTo(0, height + 12)
      .closePath()
      .fill({ color, alpha })
  }
  // Eyes that open when a player comes close
  const open = 2 + hunger * 13
  for (const side of [0, 1]) {
    const x = 20 + side * 26
    const y = height * 0.42 + Math.sin(time * 1.3) * 10
    graphics
      .ellipse(x, y, 10, open)
      .fill(COLORS.voidGlow)
      .ellipse(x + 3, y, 3, open * 0.75)
      .fill(COLORS.void)
  }
}

/** It lies on the ground under a player, and is smaller the higher they are. */
export const drawShadow = (
  graphics: Graphics,
  level: Level,
  player: Player,
) => {
  if (player.form !== null && player.isGrounded) return
  const column = Math.floor(player.x / TILE)
  const row = level.rows.findIndex(
    (_, each) => each * TILE >= player.y - 1 && isSolid(level, column, each),
  )
  if (row < 0) return
  const height = Math.max(0, row * TILE - player.y) / PIXEL
  const size = Math.max(0.3, 1 - height / 160)
  graphics
    .ellipse(player.x / PIXEL, (row * TILE) / PIXEL + 3, 17 * size, 4 * size)
    .fill({ color: COLORS.ink, alpha: 0.35 * size })
}

export const drawSpikes = (graphics: Graphics, { spikes }: Level) => {
  for (const { x, y } of spikes) {
    const [middle, floor] = [x / PIXEL, y / PIXEL]
    for (const at of [-16, 0, 16]) {
      graphics
        .poly([
          middle + at - 8,
          floor,
          middle + at,
          floor - 26,
          middle + at + 8,
          floor,
        ])
        .fill(COLORS.metalLight)
        .stroke({ width: 2, color: COLORS.ink })
        .poly([
          middle + at - 3,
          floor - 16,
          middle + at,
          floor - 26,
          middle + at + 3,
          floor - 16,
        ])
        .fill(COLORS.shot)
    }
  }
}

/** A rock with a face, as it can't help it. */
export const drawRock = (
  graphics: Graphics,
  x: number,
  y: number,
  /** From 0, when it has only begun to grow, to 1. */
  size: number,
  angle: number,
  isAwake: boolean,
) => {
  const corners = Array.from({ length: 8 }, (_, i) => {
    const at = angle + (i * Math.PI) / 4
    const far = (18 + noise(i, 4) * 6) * size
    return [x + Math.cos(at) * far, y + Math.sin(at) * far]
  }).flat()
  graphics
    .poly(corners)
    .fill(COLORS.rock)
    .stroke({ width: 3, color: COLORS.ink })
    .ellipse(x - 5 * size, y - 11 * size, 7 * size, 3 * size)
    .fill({ color: COLORS.white, alpha: 0.25 })
  if (size < 0.9) return
  for (const side of [-1, 1]) {
    const eye = x + side * 7
    if (isAwake) {
      graphics
        .circle(eye, y - 1, 5.5)
        .fill(COLORS.white)
        .circle(eye, y + 1.5, 2.5)
        .fill(COLORS.ink)
    } else {
      graphics
        .moveTo(eye - 4, y)
        .lineTo(eye + 4, y)
        .stroke({ width: 2.5, color: COLORS.ink, cap: "round" })
    }
  }
  if (isAwake) graphics.ellipse(x, y + 11, 4, 4.5).fill(COLORS.ink)
}

/** Where something is about to come down. `urgency` goes from 0 to 1. */
export const drawTarget = (
  graphics: Graphics,
  x: number,
  floor: number,
  width: number,
  urgency: number,
  time: number,
) => {
  const blink = 0.55 + 0.45 * Math.sin(time * (12 + urgency * 14))
  graphics
    .ellipse(x, floor + 2, width * (1.5 - urgency * 0.5), 7)
    .fill({ color: COLORS.shot, alpha: 0.25 + 0.5 * urgency * blink })
    .stroke({ width: 2.5, color: COLORS.shot, alpha: 0.5 + 0.5 * urgency })
}

/** The y of the first ground below a place, in pixels, if there is any. */
const floorBelow = (level: Level, { x, y }: Place): number | null => {
  const column = Math.floor(x / TILE)
  const row = level.rows.findIndex(
    (_, each) => each * TILE >= y && isSolid(level, column, each),
  )
  return row < 0 ? null : (row * TILE) / PIXEL
}

type InView = Readonly<{ left: number; right: number }>

/** The rocks that hang, up to their fall, and where they will come down. */
export const drawHangingRocks = (
  graphics: Graphics,
  /** Lies over the ground. */
  marks: Graphics,
  level: Level,
  ground: Level,
  step: number,
  view: InView,
  time: number,
) => {
  for (const spot of level.rocks) {
    const [x, floor] = [spot.x / PIXEL, spot.y / PIXEL]
    if (x < view.left - 30 || x > view.right + 30) continue
    const shaking = shakingOf(spot, step)
    const grown = Math.min(1, sinceFall(spot, step) / ROCK_STEPS / 0.45)
    const shake = shaking > 0 ? Math.sin(time * 60) * (1 + shaking * 3) : 0
    const top = floor - TILE / PIXEL
    for (const side of [-1, 1]) {
      graphics
        .moveTo(x + side * 14, top)
        .quadraticCurveTo(x + side * 16, top + 8, x + side * 9, top + 14)
        .stroke({ width: 4, color: COLORS.dirtDark, cap: "round" })
    }
    drawRock(graphics, x + shake, floor - 24, grown, 0.2, shaking > 0)
    if (shaking === 0) continue
    for (let i = 0; i < 4; i += 1) {
      const fallen = (time * 1.6 + i / 4) % 1
      graphics
        .circle(x + (noise(i, 2) - 0.5) * 36, floor + fallen * 60, 2.5)
        .fill({ color: COLORS.dirtLight, alpha: 1 - fallen })
    }
    const below = floorBelow(ground, spot)
    if (below !== null) drawTarget(marks, x, below, 22, shaking, time)
  }
}

export const drawFallingRocks = (
  graphics: Graphics,
  ground: Level,
  rocks: readonly Place[],
  time: number,
) => {
  for (const rock of rocks) {
    const [x, y] = [rock.x / PIXEL, rock.y / PIXEL]
    const below = floorBelow(ground, rock)
    if (below !== null) drawTarget(graphics, x, below, 22, 1, time)
    for (const side of [-1, 0, 1]) {
      graphics
        .moveTo(x + side * 13, y - 30 + Math.abs(side) * 4)
        .lineTo(x + side * 13, y - 52)
        .stroke({ width: 2.5, color: COLORS.white, alpha: 0.35 })
    }
    drawRock(graphics, x, y, 1, 0.2 + y / 60, true)
  }
}

export const drawVines = (
  graphics: Graphics,
  level: Level,
  view: InView,
  time: number,
) => {
  for (const { x: middle, top: from, bottom } of level.vines) {
    const x = middle / PIXEL
    if (x < view.left - 30 || x > view.right + 30) continue
    const top = from / PIXEL
    const length = (bottom - from) / PIXEL
    // It hangs still at its top, and swings a little at its end.
    const at = (down: number) =>
      x +
      Math.sin(down / 26 + x) * 3 +
      Math.sin(time * 1.4 + x) * 5 * (down / length) ** 2
    for (const [width, color] of [
      [9, COLORS.ink],
      [5, COLORS.grassDark],
    ]) {
      graphics.moveTo(at(0), top)
      for (let down = 6; down <= length; down += 6) {
        graphics.lineTo(at(down), top + down)
      }
      graphics.stroke({ width, color, cap: "round", join: "round" })
    }
    for (let i = 0; i * 21 + 12 < length; i += 1) {
      const down = i * 21 + 12
      const side = i % 2 ? 1 : -1
      const y = top + down
      const near = at(down)
      graphics
        .moveTo(near, y)
        .quadraticCurveTo(near + side * 9, y - 12, near + side * 19, y + 1)
        .quadraticCurveTo(near + side * 8, y + 7, near, y)
        .fill(noise(i, x) > 0.4 ? COLORS.grass : COLORS.grassDark)
        .stroke({ width: 1.5, color: COLORS.ink })
    }
  }
}

/** What the Colossus throws, as it rolls through the air. */
export const drawBoulder = (graphics: Graphics, x: number, y: number) => {
  for (const side of [-1, 0, 1]) {
    graphics
      .moveTo(x - 28, y + side * 12)
      .lineTo(x - 54 + Math.abs(side) * 8, y + side * 12)
      .stroke({ width: 3, color: COLORS.white, alpha: 0.4 })
  }
  drawRock(graphics, x, y, 1, x / 22, true)
}
