import { Application, Assets, Container, Graphics, Text } from "pixi.js"
import fontUrl from "@/assets/fonts/OpenSans-Medium.ttf"
import type { Box } from "@/src/sim/box"
import { bridgeOf } from "@/src/sim/bridge"
import { isSolid, type Level } from "@/src/sim/level"
import { BODY_HEIGHT, BODY_WIDTH, type Player } from "@/src/sim/player"
import { shieldOf } from "@/src/sim/shield"
import { boxOfShot, SHOT_SPEED } from "@/src/sim/shots"
import { PIXEL, TILE } from "@/src/sim/units"
import { VIEW_WIDTH, type Outcome, type Who, type World } from "@/src/sim/world"

const FONT = "OpenSans Medium"
const COLORS = {
  sky: 0x20242c,
  ground: 0x6b7280,
  finish: 0x4ade80,
  cannon: 0x111318,
  shot: 0xf87171,
  edge: 0xef4444,
  arm: 0xe5e7eb,
  jeff: 0xf59e0b,
  jacob: 0x38bdf8,
}
const NAMES: Record<Who, string> = { jeff: "Jeff", jacob: "Jacob" }
const HINTS: Record<Who, string> = {
  jeff: "Jeff: A D run, W jump, hold S bridge, E pull Jacob",
  jacob: "Jacob: ← → run, ↑ jump, hold ↓ shield, / pull Jeff",
}
const BRIDGE_THICKNESS = 10
const EDGE_WIDTH = 6

const message = (outcome: Outcome): string => {
  if (outcome.isWon) return "You both made it!"
  const name = NAMES[outcome.who]
  return {
    edge: `${name} was left behind`,
    fall: `${name} fell`,
    shot: `${name} was shot`,
  }[outcome.how]
}

const between = (from: number, to: number, alpha: number) =>
  from + (to - from) * alpha

/** Where a player is drawn: on the way from one step to the next. */
const playerBetween = (from: Player, to: Player, alpha: number): Player => ({
  ...to,
  x: between(from.x, to.x, alpha),
  y: between(from.y, to.y, alpha),
})

const fillBox = (graphics: Graphics, box: Box, color: number) =>
  graphics
    .rect(
      box.left / PIXEL,
      box.top / PIXEL,
      (box.right - box.left) / PIXEL,
      (box.bottom - box.top) / PIXEL,
    )
    .fill(color)

const drawLevel = (level: Level): Graphics => {
  const graphics = new Graphics()
  level.rows.forEach((_, row) => {
    for (let column = 0; column < level.columns; column += 1) {
      if (!isSolid(level, column, row)) continue
      const left = column * TILE
      const top = row * TILE
      const box = { left, top, right: left + TILE, bottom: top + TILE }
      fillBox(graphics, box, COLORS.ground)
    }
  })
  if (level.finish !== null) {
    const box = {
      left: level.finish,
      right: level.finish + 6 * PIXEL,
      top: 0,
      bottom: level.jeffStart.y,
    }
    fillBox(graphics, box, COLORS.finish)
  }
  for (const { x, y } of level.cannons) {
    const box = {
      left: x - TILE / 2,
      right: x + TILE / 2,
      top: y - 1.4 * TILE,
      bottom: y,
    }
    fillBox(graphics, box, COLORS.cannon)
  }
  return graphics
}

const drawPlayer = (graphics: Graphics, player: Player, color: number) => {
  const left = player.x - BODY_WIDTH / 2
  const top = player.y - BODY_HEIGHT
  const body = { left, top, right: left + BODY_WIDTH, bottom: player.y }
  fillBox(graphics, body, color)
  // An eye, on the side that they face
  graphics
    .circle((player.x + player.facing * 6 * PIXEL) / PIXEL, top / PIXEL + 12, 4)
    .fill(COLORS.cannon)
}

const drawJeff = (graphics: Graphics, jeff: Player) => {
  const bridge = bridgeOf(jeff)
  if (!bridge) {
    drawPlayer(graphics, jeff, COLORS.jeff)
    return
  }
  const box = {
    left: bridge.left,
    right: bridge.right,
    top: bridge.y,
    bottom: bridge.y + BRIDGE_THICKNESS * PIXEL,
  }
  fillBox(graphics, box, COLORS.jeff)
}

const drawJacob = (graphics: Graphics, jacob: Player) => {
  drawPlayer(graphics, jacob, COLORS.jacob)
  const shield = shieldOf(jacob)
  if (!shield) return
  const front = jacob.facing > 0 ? shield.right : shield.left
  const back = front - jacob.facing * 8 * PIXEL
  const box = {
    ...shield,
    left: Math.min(front, back),
    right: Math.max(front, back),
  }
  fillBox(graphics, box, COLORS.jacob)
}

export type View = Readonly<{
  /** Draws what lies between two worlds, a step apart: from 0 to 1. */
  draw: (previous: World, current: World, alpha: number) => void
  /** Calls back before each drawing. */
  onFrame: (callback: () => void) => void
}>

export const createView = async (level: Level): Promise<View> => {
  const app = new Application()
  await app.init({
    background: 0x000000,
    resizeTo: window,
    autoDensity: true,
    resolution: window.devicePixelRatio,
    antialias: true,
  })
  // Named here, as the name of the built file has a hash in it.
  await Assets.load({ src: fontUrl, data: { family: FONT } })
  document.body.appendChild(app.canvas)

  const width = VIEW_WIDTH / PIXEL
  const height = (level.rows.length * TILE) / PIXEL

  const text = (content: string, fontSize: number) =>
    new Text({
      text: content,
      style: { fontFamily: FONT, fontSize, fill: 0xffffff, align: "center" },
      resolution: 2 * window.devicePixelRatio,
    })
  const hints = text(`${HINTS.jeff}\n${HINTS.jacob}`, 18)
  hints.position.set(60, 110)
  const moving = new Graphics()
  const scenery = new Container()
  scenery.addChild(drawLevel(level), hints, moving)

  const edge = new Graphics().rect(0, 0, EDGE_WIDTH, height).fill(COLORS.edge)
  const ending = text("", 40)
  ending.anchor.set(0.5)
  ending.position.set(width / 2, height / 3)

  const sky = new Graphics().rect(0, 0, width, height).fill(COLORS.sky)
  const mask = new Graphics().rect(0, 0, width, height).fill(0xffffff)
  const frame = new Container()
  frame.addChild(sky, scenery, edge, ending, mask)
  frame.mask = mask
  app.stage.addChild(frame)

  /** Shows the same part of the level in every window. */
  const fit = () => {
    const scale = Math.min(app.screen.width / width, app.screen.height / height)
    frame.scale.set(scale)
    frame.position.set(
      (app.screen.width - width * scale) / 2,
      (app.screen.height - height * scale) / 2,
    )
  }

  return {
    draw(previous, current, alphaNow) {
      fit()
      // Once the game has ended, nothing is on its way.
      const alpha = previous === current ? 1 : alphaNow
      const camera = between(previous.camera, current.camera, alpha)
      scenery.x = -camera / PIXEL

      const [jeff, jacob] = (["jeff", "jacob"] as const).map((who) =>
        playerBetween(previous.players[who], current.players[who], alpha),
      )
      moving.clear()
      for (const { x, y } of current.shots) {
        const box = boxOfShot({ x: x + SHOT_SPEED * (1 - alpha), y })
        fillBox(moving, box, COLORS.shot)
      }
      if (jeff.isPulled || jacob.isPulled) {
        const middle = BODY_HEIGHT / 2
        moving
          .moveTo(jeff.x / PIXEL, (jeff.y - middle) / PIXEL)
          .lineTo(jacob.x / PIXEL, (jacob.y - middle) / PIXEL)
          .stroke({ width: 4, color: COLORS.arm })
      }
      drawJeff(moving, jeff)
      drawJacob(moving, jacob)

      const { outcome } = current
      ending.text = outcome ? `${message(outcome)}\nPress R to run again` : ""
    },
    onFrame(callback) {
      app.ticker.add(callback)
    },
  }
}
