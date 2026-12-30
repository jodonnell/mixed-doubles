import { Application, Assets, Container, Graphics, Text } from "pixi.js"
import fontUrl from "@/assets/fonts/OpenSans-Medium.ttf"
import type { GameEvent } from "@/src/session/events"
import type { Level } from "@/src/sim/level"
import type { Player } from "@/src/sim/player"
import { SHOT_SPEED } from "@/src/sim/shots"
import { PIXEL, TILE } from "@/src/sim/units"
import { VIEW_WIDTH, type Outcome, type Who, type World } from "@/src/sim/world"
import { createBackdrop } from "./backdrop"
import { createCharacters } from "./characters"
import { createEffects } from "./effects"
import { drawCannon, drawFinish, drawShot, drawVoid } from "./props"
import { drawTerrain } from "./terrain"

const FONT = "OpenSans Medium"
const NAMES: Record<Who, string> = { jeff: "Jeff", jacob: "Jacob" }
const HINTS: Record<Who, string> = {
  jeff: "Jeff: A D run, W jump, hold S bridge, E pull Jacob",
  jacob: "Jacob: ← → run, ↑ jump, hold ↓ shield, / pull Jeff",
}
/** What is seen of the void, to the left of where players are lost. */
const VOID_WIDTH = 72
/** From how close to the void a player is in danger, in pixels. */
const DANGER = 190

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

export type View = Readonly<{
  /** Draws what lies between two worlds, a step apart: from 0 to 1. */
  draw: (previous: World, current: World, alpha: number) => void
  /** Shows what just happened, given the world after it. */
  react: (event: GameEvent, world: World) => void
  /** Forgets what was going on, as the game starts over. */
  reset: () => void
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

  const width = VOID_WIDTH + VIEW_WIDTH / PIXEL
  const height = (level.rows.length * TILE) / PIXEL

  const text = (content: string, fontSize: number) =>
    new Text({
      text: content,
      style: { fontFamily: FONT, fontSize, fill: 0xffffff, align: "center" },
      resolution: 2 * window.devicePixelRatio,
    })
  const hints = text(`${HINTS.jeff}\n${HINTS.jacob}`, 18)
  hints.position.set(60, 110)

  const backdrop = createBackdrop(width, height, (level.columns * TILE) / PIXEL)
  const props = new Graphics()
  const shots = new Graphics()
  const characters = createCharacters()
  const effects = createEffects()
  const scenery = new Container()
  scenery.addChild(
    props,
    drawTerrain(level),
    hints,
    shots,
    characters.container,
    effects.graphics,
  )
  const theVoid = new Graphics()
  const ending = text("", 40)
  ending.anchor.set(0.5)
  ending.position.set(width / 2, height / 3)

  const mask = new Graphics().rect(0, 0, width, height).fill(0xffffff)
  const frame = new Container()
  frame.addChild(backdrop.container, scenery, theVoid, ending, mask)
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

  /** Seconds that were drawn, all in all and since the game ended. */
  let time = 0
  let ended = 0
  /** For each cannon by its place, from 1, as it fires, to 0. */
  const recoils = new Map<number, number>()

  return {
    draw(previous, current, alphaNow) {
      fit()
      const delta = app.ticker.deltaMS / 1000
      time += delta
      ended = current.outcome ? ended + delta : 0
      // Once the game has ended, nothing is on its way.
      const alpha = previous === current ? 1 : alphaNow
      const camera = between(previous.camera, current.camera, alpha) / PIXEL
      const shaken = effects.draw(delta)
      scenery.position.set(VOID_WIDTH - camera + shaken.x, shaken.y)
      backdrop.draw(camera, time)

      props.clear()
      for (const { x, y } of level.cannons) {
        const recoil = Math.max(0, (recoils.get(x) ?? 0) - delta * 4)
        recoils.set(x, recoil)
        drawCannon(props, x / PIXEL, y / PIXEL, recoil)
      }
      drawFinish(props, level, time)
      shots.clear()
      for (const { x, y } of current.shots) {
        const left = x + SHOT_SPEED * (1 - alpha)
        drawShot(shots, left / PIXEL, y / PIXEL, time)
      }

      const [jeff, jacob] = (["jeff", "jacob"] as const).map((who) =>
        playerBetween(previous.players[who], current.players[who], alpha),
      )
      const danger = ({ x }: Player) =>
        Math.max(0, Math.min(1, 1 - (x / PIXEL - camera) / DANGER))
      characters.draw({
        jeff,
        jacob,
        outcome: current.outcome,
        ended,
        time,
        delta,
        isInDanger: { jeff: danger(jeff) > 0, jacob: danger(jacob) > 0 },
      })
      theVoid.clear()
      const hunger = Math.max(danger(jeff), danger(jacob))
      drawVoid(theVoid, VOID_WIDTH, height, time, hunger)

      const { outcome } = current
      ending.text = outcome ? `${message(outcome)}\nPress R to run again` : ""
    },
    react(event, world) {
      characters.react(event)
      effects.react(event, world)
      if (event.kind === "fire") recoils.set(event.at.x, 1)
    },
    reset() {
      characters.reset()
      effects.reset()
      recoils.clear()
      ended = 0
    },
    onFrame(callback) {
      app.ticker.add(callback)
    },
  }
}
