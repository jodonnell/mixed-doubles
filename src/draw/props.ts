import type { Graphics } from "pixi.js"
import { isSolid, type Level } from "@/src/sim/level"
import type { Player } from "@/src/sim/player"
import { PIXEL, TILE } from "@/src/sim/units"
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
