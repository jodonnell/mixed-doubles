import {
  Application,
  Assets,
  Container,
  Graphics,
  UPDATE_PRIORITY,
} from "pixi.js"
import fontUrl from "@/assets/fonts/OpenSans-Medium.ttf"
import type { GameEvent } from "@/src/session/events"
import type { Level } from "@/src/sim/level"
import type { Player } from "@/src/sim/player"
import { PIXEL, TILE } from "@/src/sim/units"
import { VIEW_WIDTH, type World } from "@/src/sim/world"
import { groundOf } from "@/src/sim/blocks"
import { createAtmosphere } from "./atmosphere"
import { createBlocks } from "./blocks"
import { createBackdrop } from "./backdrop"
import { createColossusView } from "./colossus"
import { createCharacters } from "./characters"
import { createEffects } from "./effects"
import { createEndCard, type Result } from "./endCard"
import { drawGrass, growGrass } from "./grass"
import { createOverlay } from "./overlay"
import { COLORS } from "./palette"
import { createProgress } from "./progress"
import {
  drawBoulder,
  drawCannon,
  drawFallingRocks,
  drawFinish,
  drawHangingRocks,
  drawShadow,
  drawShot,
  drawSpikes,
  drawVines,
  drawVoid,
} from "./props"
import { createSigns } from "./signs"
import { drawTerrain, drawTunnels } from "./terrain"
import { FONT } from "./words"

/** What is seen of the void, to the left of where players are lost. */
const VOID_WIDTH = 72
/** From how close to the void a player is in danger, in pixels. */
const DANGER = 140
/** What the Colossus says each time that the ruins hit him. */
const OUCHES = ["OUCH!", "MY CROWN!", "NOT AGAIN!"]
/** How much closer a replay looks. */
const REPLAY_ZOOM = 1.5

const between = (from: number, to: number, alpha: number) =>
  from + (to - from) * alpha

/** Where a player is drawn: on the way from one step to the next. */
const playerBetween = (from: Player, to: Player, alpha: number): Player => ({
  ...to,
  x: between(from.x, to.x, alpha),
  y: between(from.y, to.y, alpha),
})

/** How close a player is to being eaten: 1 is there, and 0 is well away. */
export const dangerOf = ({ x }: Player, camera: number): number =>
  Math.max(0, Math.min(1, 1 - (x - camera) / PIXEL / DANGER))

/** What there is to draw. */
type Shown = Readonly<{
  /** Two worlds, a step apart, and how far it is between them: from 0 to 1. */
  previous: World
  current: World
  alpha: number
  isWaiting: boolean
  isPaused: boolean
  isReplay: boolean
  /** It is missing until the game has ended. */
  result: Result | null
}>

export type View = Readonly<{
  draw: (shown: Shown) => void
  /** Shows what just happened, given the world after it. */
  react: (event: GameEvent, world: World) => void
  /** Forgets what was going on, as the game starts over. */
  reset: (world: World) => void
  show: (isShown: boolean) => void
}>

export type Stage = Readonly<{
  app: Application
  /** Calls back before each drawing, with the seconds since the last. */
  onFrame: (callback: (delta: number) => void) => void
  /** Leaves the picture as it is, which spares a slow computer. */
  setStill: (isStill: boolean) => void
}>

export const createStage = async (): Promise<Stage> => {
  const app = new Application()
  await app.init({
    background: COLORS.void,
    resizeTo: window,
    autoDensity: true,
    resolution: window.devicePixelRatio,
    antialias: true,
  })
  // Named here, as the name of the built file has a hash in it.
  await Assets.load({ src: fontUrl, data: { family: FONT } })
  document.body.appendChild(app.canvas)
  let isDrawn = true
  return {
    app,
    onFrame(callback) {
      app.ticker.add(({ deltaMS }) => callback(deltaMS / 1000))
      // The first drawing takes long, so it is done before anybody plays.
      app.render()
    },
    setStill(isStill) {
      if (isStill === !isDrawn) return
      isDrawn = !isStill
      if (isStill) app.ticker.remove(app.render, app)
      else app.ticker.add(app.render, app, UPDATE_PRIORITY.LOW)
    },
  }
}

/** The pictures of one level. */
export const createView = ({ app }: Stage, level: Level): View => {
  const width = VOID_WIDTH + VIEW_WIDTH / PIXEL
  const height = (level.rows.length * TILE) / PIXEL
  const length = (level.columns * TILE) / PIXEL

  const backdrop = createBackdrop(width, height, length)
  const atmosphere = createAtmosphere(level, width, height, VOID_WIDTH)
  const blades = growGrass(level)
  const signs = createSigns(level)
  const blocks = createBlocks(level)
  const props = new Graphics()
  const grass = new Graphics()
  const shots = new Graphics()
  const characters = createCharacters()
  const effects = createEffects()
  const colossus =
    level.chaseEnd === null
      ? null
      : createColossusView(VOID_WIDTH, length, height)
  const scenery = new Container()
  scenery.addChild(
    drawTunnels(level),
    props,
    drawTerrain(level),
    blocks.graphics,
    signs.container,
    shots,
    ...(colossus ? [colossus.front] : []),
    characters.container,
    grass,
    effects.graphics,
  )
  const theVoid = new Graphics()
  const progress = createProgress(level)
  progress.graphics.position.set(width / 2 - 150, height - 22)
  const overlay = createOverlay(width, height)
  const endCard = createEndCard()
  endCard.container.position.set(width / 2, height * 0.3)

  /** Everything that a replay looks at from closer by. */
  const stage = new Container()
  stage.addChild(
    backdrop.container,
    ...(colossus ? [colossus.behind] : []),
    scenery,
    atmosphere.container,
    theVoid,
  )
  const mask = new Graphics().rect(0, 0, width, height).fill(0xffffff)
  const frame = new Container()
  frame.addChild(
    stage,
    progress.graphics,
    overlay.container,
    endCard.container,
    mask,
  )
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

  /** Seconds that were drawn. */
  let time = 0
  /** Seconds since the game ended, and since the ending in the world that is shown. */
  let sinceResult = 0
  let sinceOutcome = 0
  let zoom = 1
  let camera = 0
  /** For each cannon by its place, from 1, as it fires, to 0. */
  const recoils = new Map<number, number>()

  /** Looks closer at whoever lost it, but never past the edge of the picture. */
  const look = (isReplay: boolean, delta: number, at: Player | null) => {
    const wanted = isReplay ? REPLAY_ZOOM : 1
    zoom += (wanted - zoom) * Math.min(1, delta * 5)
    stage.scale.set(zoom)
    const focus = at
      ? { x: at.x / PIXEL - camera + VOID_WIDTH, y: at.y / PIXEL - 60 }
      : { x: width / 2, y: height / 2 }
    const inside = (place: number, size: number) =>
      Math.max(size - size * zoom, Math.min(0, size / 2 - place * zoom))
    stage.position.set(inside(focus.x, width), inside(focus.y, height * 1.12))
    stage.y = Math.max(height - height * zoom, stage.y)
  }

  return {
    draw({ previous, current, alpha: shownAlpha, ...shown }) {
      fit()
      const delta = shown.isPaused ? 0 : app.ticker.deltaMS / 1000
      time += delta
      sinceResult = shown.result ? sinceResult + delta : 0
      sinceOutcome = current.outcome ? sinceOutcome + delta : 0
      // Once the game has ended, nothing is on its way.
      const alpha = previous === current ? 1 : shownAlpha
      camera = between(previous.camera, current.camera, alpha) / PIXEL
      const shaken = effects.draw(delta)
      scenery.position.set(VOID_WIDTH - camera + shaken.x, shaken.y)
      backdrop.draw(camera, time)
      signs.draw(time, camera)
      colossus?.draw(current, alpha, camera, time, delta)

      const [jeff, jacob] = (["jeff", "jacob"] as const).map((who) =>
        playerBetween(previous.players[who], current.players[who], alpha),
      )
      const danger = {
        jeff: dangerOf(jeff, camera * PIXEL),
        jacob: dangerOf(jacob, camera * PIXEL),
      }

      const inView = { left: camera, right: camera + width }
      const ground = groundOf(level, current.blocks)
      props.clear()
      drawVines(props, level, inView, time)
      for (const { x, y } of level.cannons) {
        const recoil = Math.max(0, (recoils.get(x) ?? 0) - delta * 4)
        recoils.set(x, recoil)
        drawCannon(props, x / PIXEL, y / PIXEL, recoil)
      }
      drawSpikes(props, level)
      drawFinish(props, level, time)
      blocks.draw(current, time, delta)
      shots.clear()
      drawHangingRocks(props, shots, level, ground, current.step, inView, time)
      for (const player of [jeff, jacob]) drawShadow(shots, ground, player)
      for (const { x, y, speedX } of current.shots) {
        const at = (x - speedX * (1 - alpha)) / PIXEL
        if (speedX < 0) drawShot(shots, at, y / PIXEL, time)
        else drawBoulder(shots, at, y / PIXEL)
      }
      drawFallingRocks(
        shots,
        ground,
        current.rocks.map(({ x, y, speedY }) => ({
          x,
          y: y - speedY * (1 - alpha),
        })),
        time,
      )
      grass.clear()
      drawGrass(grass, blades, inView, [jeff, jacob], time)

      characters.draw({
        jeff,
        jacob,
        outcome: current.outcome,
        ended: sinceOutcome,
        time,
        delta,
        isInDanger: { jeff: danger.jeff > 0, jacob: danger.jacob > 0 },
      })
      theVoid.clear()
      const hunger = Math.max(danger.jeff, danger.jacob)
      drawVoid(theVoid, VOID_WIDTH, height, time, hunger)
      atmosphere.draw(camera, time, delta, hunger)

      const outcome = shown.result?.outcome
      const loser =
        outcome && !outcome.isWon ? { jeff, jacob }[outcome.who] : null
      look(shown.isReplay, delta, loser)
      progress.draw(current)
      overlay.draw(delta, time, shown)
      endCard.draw(shown.result, sinceResult)
    },
    react(event, world) {
      characters.react(event)
      effects.react(event, world)
      colossus?.react(event)
      if (event.kind === "fire") recoils.set(event.at.x, 1)
      if (event.kind === "checkpoint") {
        overlay.popUp("CHECKPOINT", COLORS.good, width / 2, 170)
      }
      if (event.kind === "aim" && event.by === "throw") {
        overlay.popUp("BEHIND YOU!", COLORS.shot, 420, 60)
      }
      if (event.kind === "ruin") {
        const words = OUCHES[Math.min(event.count, OUCHES.length) - 1]
        overlay.popUp(words, COLORS.sun, 250, 110)
      }
      if (event.kind === "clutch") {
        const { x, y } = world.players[event.who]
        const left = (x - world.camera) / PIXEL + VOID_WIDTH
        overlay.popUp("CLUTCH!", COLORS[event.who], left, y / PIXEL - 90)
      }
    },
    reset({ camera: start, players }) {
      characters.reset()
      effects.reset()
      colossus?.reset()
      recoils.clear()
      zoom = 1
      overlay.openFrom(
        (players.jacob.x - start) / PIXEL + VOID_WIDTH - 24,
        players.jacob.y / PIXEL - 20,
      )
    },
    show: (isShown) => (frame.visible = isShown),
  }
}
