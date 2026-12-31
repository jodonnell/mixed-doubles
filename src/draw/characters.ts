import { Container, Graphics } from "pixi.js"
import type { GameEvent } from "@/src/session/events"
import { bridgeOf } from "@/src/sim/bridge"
import { BALL_SIZE } from "@/src/sim/ball"
import { LADDER_HEIGHT } from "@/src/sim/ladder"
import type { Player } from "@/src/sim/player"
import { ROOF_BEHIND } from "@/src/sim/shield"
import { PIXEL } from "@/src/sim/units"
import type { Outcome, Who } from "@/src/sim/world"
import { COLORS } from "./palette"

const WIDTH = 28
const HEIGHT = 40
/** How long a change of form takes to be seen. In the game it is done at once. */
const UNFOLD_SECONDS = 0.1

type Look = Readonly<{
  body: number
  dark: number
}>
const LOOKS: Record<Who, Look> = {
  jeff: { body: COLORS.jeff, dark: COLORS.jeffDark },
  jacob: { body: COLORS.jacob, dark: COLORS.jacobDark },
}

/** What the drawing of a player remembers from one frame to the next. */
type Motion = {
  /** How stretched they are: 1 is not at all. It springs back. */
  stretch: number
  stretchSpeed: number
  /** How far they have run, for their legs. */
  stride: number
  lastX: number
  /** Seconds since they last changed form. */
  sinceForm: number
  /** Goes from 1, as the shield is hit, to 0. */
  flash: number
}
const atRest = (): Motion => ({
  stretch: 1,
  stretchSpeed: 0,
  stride: 0,
  lastX: 0,
  sinceForm: 1,
  flash: 0,
})

type Face = Readonly<{
  facing: number
  /** Where they look, from -1 to 1 each way. */
  lookX: number
  lookY: number
  isBlinking: boolean
  mood: "calm" | "effort" | "worried" | "happy"
}>

const drawFace = (graphics: Graphics, x: number, y: number, face: Face) => {
  const { facing, lookX, lookY, isBlinking, mood } = face
  for (const side of [-1, 1]) {
    const eyeX = x + facing * 4 + side * 5.5
    if (isBlinking) {
      graphics
        .moveTo(eyeX - 3.5, y)
        .lineTo(eyeX + 3.5, y)
        .stroke({ width: 2, color: COLORS.ink, cap: "round" })
      continue
    }
    const size = mood === "worried" ? 6 : 5
    graphics
      .circle(eyeX, y, size)
      .fill(COLORS.white)
      .circle(eyeX + lookX * 2.2, y + lookY * 2.2, 2.5)
      .fill(COLORS.ink)
  }
  const mouthX = x + facing * 4
  const mouthY = y + 11
  if (mood === "worried") {
    graphics.ellipse(mouthX, mouthY + 1, 3.5, 4.5).fill(COLORS.ink)
  } else if (mood === "effort") {
    graphics.roundRect(mouthX - 5, mouthY - 2, 10, 4.5, 1.5).fill(COLORS.white)
    graphics.stroke({ width: 1.5, color: COLORS.ink })
  } else {
    const depth = mood === "happy" ? 7 : 3.5
    graphics
      .moveTo(mouthX - 5, mouthY - 1)
      .quadraticCurveTo(mouthX, mouthY + depth, mouthX + 5, mouthY - 1)
      .stroke({ width: 2, color: COLORS.ink, cap: "round" })
  }
}

/** A builder's helmet. */
const drawHardHat = (
  graphics: Graphics,
  x: number,
  y: number,
  facing: number,
) =>
  graphics
    .moveTo(x - 13, y)
    .arc(x, y, 13, Math.PI, 0)
    .closePath()
    .fill(COLORS.jeffHat)
    .stroke({ width: 2, color: COLORS.ink })
    .roundRect(x - 15 + facing * 3, y - 2, 30, 5, 2.5)
    .fill(COLORS.jeffHat)
    .stroke({ width: 2, color: COLORS.ink })

/** A knight's helmet, with a feather. */
const drawHelmet = (graphics: Graphics, x: number, y: number, facing: number) =>
  graphics
    .moveTo(x - facing * 2, y - 11)
    .quadraticCurveTo(x - facing * 8, y - 26, x - facing * 20, y - 14)
    .quadraticCurveTo(x - facing * 10, y - 16, x - facing * 2, y - 11)
    .fill(COLORS.shot)
    .stroke({ width: 1.5, color: COLORS.ink })
    .moveTo(x - 14, y + 3)
    .lineTo(x - 14, y)
    .arc(x, y, 14, Math.PI, 0)
    .lineTo(x + 14, y + 3)
    .closePath()
    .fill(COLORS.jacobHat)
    .stroke({ width: 2, color: COLORS.ink })

const drawBody = (
  graphics: Graphics,
  who: Who,
  player: Player,
  { stride }: Motion,
  face: Face,
) => {
  const { body, dark } = LOOKS[who]
  const swing = player.isGrounded ? Math.sin(stride / 9) * 7 : 5
  for (const side of [-1, 1]) {
    const lift = player.isGrounded
      ? Math.max(0, Math.cos(stride / 9) * side) * 4 * Math.min(1, stride)
      : 0
    graphics
      .roundRect(side * (swing + 2) - 5, -9 - lift, 10, 9, 4)
      .fill(dark)
      .stroke({ width: 2, color: COLORS.ink })
  }
  graphics
    .roundRect(-WIDTH / 2, -HEIGHT, WIDTH, HEIGHT - 5, 11)
    .fill(body)
    .stroke({ width: 2.5, color: COLORS.ink })
    .ellipse(-face.facing * 5, -13, 7, 5)
    .fill({ color: COLORS.white, alpha: 0.25 })
  drawFace(graphics, 0, -24, face)
  if (who === "jeff") drawHardHat(graphics, 0, -33, face.facing)
  else drawHelmet(graphics, 0, -33, face.facing)
}

/** Jeff, stretched out as planks. His face stays at his own end. */
const drawBridge = (
  graphics: Graphics,
  jeff: Player,
  unfolded: number,
  face: Face,
) => {
  const bridge = bridgeOf(jeff)
  if (!bridge) return
  const { facing } = jeff
  const back = (-facing * WIDTH) / 2
  const length = ((bridge.right - bridge.left) / PIXEL) * unfolded
  const left = facing > 0 ? back : back - length
  graphics
    .roundRect(left, 0, length, 13, 5)
    .fill(COLORS.wood)
    .stroke({ width: 2.5, color: COLORS.ink })
  for (let at = 42; at < length - 8; at += 22) {
    const x = back + facing * at
    graphics
      .moveTo(x, 1.5)
      .lineTo(x, 11.5)
      .stroke({ width: 2, color: COLORS.woodDark })
  }
  const head = back + facing * 17
  graphics
    .roundRect(head - 17, -3, 34, 29, 10)
    .fill(COLORS.jeff)
    .stroke({ width: 2.5, color: COLORS.ink })
  drawFace(graphics, head - facing * 4, 8, face)
  const hand = back + facing * length
  graphics
    .circle(hand, 6, 8)
    .fill(COLORS.jeff)
    .stroke({ width: 2.5, color: COLORS.ink })
}

const drawShield = (
  graphics: Graphics,
  facing: number,
  unfolded: number,
  flash: number,
) => {
  const height = 72 * unfolded
  const x = facing * (20 - flash * 7)
  const color = flash > 0.3 ? COLORS.white : COLORS.jacobHat
  // The roof over both of them
  const roof = (ROOF_BEHIND / PIXEL) * unfolded
  graphics
    .roundRect(facing > 0 ? x - 20 - roof : x, -height, roof + 20, 12, 6)
    .fill(color)
    .stroke({ width: 3, color: COLORS.ink })
    .roundRect(x - 11, -height, 22, height, 11)
    .fill(color)
    .stroke({ width: 3, color: COLORS.ink })
    .roundRect(x - 6, -height + 6, 12, Math.max(0, height - 12), 6)
    .fill(COLORS.jacob)
    .circle(x, -height / 2, 7)
    .fill(COLORS.jeffHat)
    .stroke({ width: 2.5, color: COLORS.ink })
}

/** Jeff at the foot of it, holding it up. */
const drawLadder = (graphics: Graphics, unfolded: number, face: Face) => {
  const height = (LADDER_HEIGHT / PIXEL) * unfolded
  for (const side of [-1, 1]) {
    graphics
      .roundRect(side * 13 - 3.5, -height, 7, height, 3)
      .fill(COLORS.wood)
      .stroke({ width: 2, color: COLORS.ink })
  }
  for (let y = 40; y < height; y += 20) {
    graphics
      .roundRect(-14, -y - 3, 28, 6, 2)
      .fill(COLORS.jeffHat)
      .stroke({ width: 1.5, color: COLORS.ink })
  }
  graphics
    .roundRect(-17, -28, 34, 28, 10)
    .fill(COLORS.jeff)
    .stroke({ width: 2.5, color: COLORS.ink })
  drawFace(graphics, 0, -17, face)
}

const drawSpring = (graphics: Graphics, time: number, face: Face) => {
  const height = 24 + Math.sin(time * 16) * 2
  graphics.moveTo(-14, -2)
  for (let i = 1; i <= 5; i += 1) {
    graphics.lineTo(i % 2 ? 14 : -14, -(height * i) / 5)
  }
  graphics
    .stroke({ width: 5, color: COLORS.metalLight, join: "round" })
    .roundRect(-22, -height - 24, 44, 25, 10)
    .fill(COLORS.jeff)
    .stroke({ width: 2.5, color: COLORS.ink })
    .roundRect(-24, -height - 28, 48, 7, 3)
    .fill(COLORS.jeffHat)
    .stroke({ width: 2, color: COLORS.ink })
  drawFace(graphics, 0, -height - 14, face)
}

/** Wings above him, that open as he turns. */
const drawWings = (graphics: Graphics, unfolded: number, facing: number) => {
  const span = 58 * unfolded
  graphics
    .poly([
      -span,
      -50,
      facing * 14,
      -72,
      span,
      -50,
      span * 0.55,
      -53,
      0,
      -46,
      -span * 0.55,
      -53,
    ])
    .fill(COLORS.jacobHat)
    .stroke({ width: 3, color: COLORS.ink, join: "round" })
    .poly([-span * 0.6, -53, facing * 14, -68, 0, -49])
    .fill(COLORS.jacob)
    .moveTo(-9, -36)
    .lineTo(-14, -50)
    .moveTo(9, -36)
    .lineTo(14, -50)
    .stroke({ width: 3, color: COLORS.ink })
}

const drawBall = (graphics: Graphics, { stride }: Motion, face: Face) => {
  const size = BALL_SIZE / PIXEL / 2
  const turned = (stride / size) * face.facing
  for (let i = 0; i < 8; i += 1) {
    const at = turned + (i * Math.PI) / 4
    const place = (angle: number, far: number) => [
      Math.cos(angle) * far,
      -size + Math.sin(angle) * far,
    ]
    graphics
      .poly([
        ...place(at - 0.2, size - 4),
        ...place(at, size + 7),
        ...place(at + 0.2, size - 4),
      ])
      .fill(COLORS.metalLight)
      .stroke({ width: 2, color: COLORS.ink })
  }
  graphics
    .circle(0, -size, size - 2)
    .fill(COLORS.jacobDark)
    .stroke({ width: 3, color: COLORS.ink })
    .circle(-7, -size - 9, 6)
    .fill({ color: COLORS.white, alpha: 0.25 })
  drawFace(graphics, 0, -size, face)
}

const drawForm = (
  graphics: Graphics,
  who: Who,
  player: Player,
  motion: Motion,
  face: Face,
  unfolded: number,
  time: number,
) => {
  if (player.form === "ladder") {
    drawLadder(graphics, unfolded, face)
    return
  }
  if (player.form === "spring") {
    drawSpring(graphics, time, face)
    return
  }
  if (player.form === "ball") {
    drawBall(graphics, motion, face)
    return
  }
  if (player.form === "glider") drawWings(graphics, unfolded, player.facing)
  drawBody(graphics, who, player, motion, face)
  if (player.form === "shield") {
    drawShield(graphics, player.facing, unfolded, motion.flash)
  }
}

/** What a frame of the players is drawn from. Places are in pixels in the level. */
type Scene = Readonly<{
  jeff: Player
  jacob: Player
  outcome: Outcome | null
  /** Seconds since the game ended. */
  ended: number
  time: number
  delta: number
  /** Whether each is close to being lost at the left. */
  isInDanger: Readonly<Record<Who, boolean>>
}>

/** Two players in one place are drawn a little apart, for both to be seen. */
const asideBy = (who: Who, player: Player, other: Player): number => {
  const gap = (player.x - other.x) / PIXEL
  const isApart = player.form !== null && player.form !== "shield"
  const room = Math.max(0, 18 - Math.abs(gap))
  if (
    isApart ||
    other.form === "ladder" ||
    Math.abs(player.y - other.y) > HEIGHT * PIXEL
  )
    return 0
  const side = gap === 0 ? (who === "jeff" ? -1 : 1) : Math.sign(gap)
  return (side * room) / 2
}

export type Characters = Readonly<{
  container: Container
  react: (event: GameEvent) => void
  draw: (scene: Scene) => void
  reset: () => void
}>

/** How whoever lost it leaves, which is only for show. */
const leave = (
  container: Container,
  how: (Outcome & { isWon: false })["how"],
  ended: number,
) => {
  if (how === "edge") {
    const left = Math.max(0, 1 - ended * 2.2)
    container.x -= ended * 90
    container.rotation = -ended * 7
    container.scale.set(left)
  } else if (how === "rock" || how === "fist") {
    // Flat, and then a slow slide out of the picture
    const flat = Math.min(1, ended * 12)
    container.scale.set(1 + flat * 0.9, 1 - flat * 0.82)
    container.y += Math.max(0, ended - 0.9) * 120
  } else if (how === "boulder") {
    container.x += ended * 340
    container.y += -300 * ended + 800 * ended * ended
    container.rotation = ended * 14
  } else if (how === "shot" || how === "spikes") {
    container.x -= ended * 170
    container.y += -430 * ended + 900 * ended * ended
    container.rotation = -ended * 11
  }
}

export const createCharacters = (): Characters => {
  const container = new Container()
  const make = () => ({ graphics: new Graphics(), motion: atRest() })
  const parts: Record<Who, ReturnType<typeof make>> = {
    jeff: make(),
    jacob: make(),
  }
  const arm = new Graphics()
  const alarm = new Graphics()
  container.addChild(arm, parts.jeff.graphics, parts.jacob.graphics, alarm)

  const drawOne = (who: Who, scene: Scene) => {
    const { graphics, motion } = parts[who]
    const { time, delta, outcome, ended } = scene
    const player = scene[who]
    const other = scene[who === "jeff" ? "jacob" : "jeff"]
    const x = player.x / PIXEL + asideBy(who, player, other)

    // The spring goes in small parts, so that a slow frame can't upset it.
    for (let left = Math.min(delta, 0.1); left > 0; left -= 0.008) {
      const part = Math.min(left, 0.008)
      motion.stretchSpeed += (1 - motion.stretch) * 420 * part
      motion.stretchSpeed *= Math.exp(-15 * part)
      motion.stretch += motion.stretchSpeed * part
    }
    const moved = Math.abs(x - motion.lastX)
    motion.stride = moved < 0.01 ? 0 : motion.stride + moved
    motion.lastX = x
    motion.sinceForm += delta
    motion.flash = Math.max(0, motion.flash - delta * 6)

    const away = other.x - player.x
    const down = other.y - player.y
    const distance = Math.max(1, Math.abs(away) + Math.abs(down))
    const isLost = outcome !== null && !outcome.isWon
    const isWorried = isLost || player.isPulled || scene.isInDanger[who]
    const face: Face = {
      facing: player.facing,
      lookX: away / distance,
      lookY: down / distance,
      isBlinking: (time + (who === "jeff" ? 0 : 1.7)) % 3.4 < 0.12,
      mood: outcome?.isWon
        ? "happy"
        : isWorried
          ? "worried"
          : player.form
            ? "effort"
            : "calm",
    }
    const unfolded = Math.min(1, motion.sinceForm / UNFOLD_SECONDS)
    const isBridge = player.form === "bridge"

    graphics.clear()
    graphics.position.set(x, player.y / PIXEL)
    graphics.rotation = player.isPulled ? Math.sin(time * 22) * 0.35 : 0
    graphics.scale.set(
      isBridge ? 1 : 2 - motion.stretch,
      isBridge ? 1 : motion.stretch,
    )
    if (!isBridge && motion.stride === 0 && player.isGrounded) {
      // Breathing
      graphics.scale.y += Math.sin(time * 4 + (who === "jeff" ? 0 : 2)) * 0.02
    }
    if (scene.isInDanger[who] && !outcome) {
      // They are heard and seen to panic.
      const top = -72 - Math.abs(Math.sin(time * 9)) * 7
      alarm
        .roundRect(x - 4, player.y / PIXEL + top, 8, 17, 3)
        .circle(x, player.y / PIXEL + top + 24, 4)
        .fill(COLORS.shot)
        .stroke({ width: 2, color: COLORS.ink })
    }
    if (outcome?.isWon) {
      graphics.y -=
        Math.abs(Math.sin(ended * 8 + (who === "jeff" ? 0 : 1))) * 22
    }
    if (isBridge) {
      drawBridge(graphics, player, unfolded, face)
    } else {
      drawForm(graphics, who, player, motion, face, unfolded, time)
    }
    if (outcome && !outcome.isWon && outcome.who === who) {
      leave(graphics, outcome.how, ended)
    }
  }

  const drawArm = ({ jeff, jacob, outcome }: Scene) => {
    arm.clear()
    if (outcome || (!jeff.isPulled && !jacob.isPulled)) return
    const [from, to, look] = jeff.isPulled
      ? [jacob, jeff, LOOKS.jacob]
      : [jeff, jacob, LOOKS.jeff]
    const start = { x: from.x / PIXEL, y: from.y / PIXEL - 18 }
    const end = { x: to.x / PIXEL, y: to.y / PIXEL - 20 }
    arm
      .moveTo(start.x, start.y)
      .lineTo(end.x, end.y)
      .stroke({ width: 12, color: COLORS.ink, cap: "round" })
      .moveTo(start.x, start.y)
      .lineTo(end.x, end.y)
      .stroke({ width: 7, color: look.body, cap: "round" })
      .circle(end.x, end.y, 9)
      .fill(look.body)
      .stroke({ width: 3, color: COLORS.ink })
  }

  const stretchTo = (who: Who, stretch: number) => {
    parts[who].motion.stretch = stretch
    parts[who].motion.stretchSpeed = 0
  }

  return {
    container,
    react(event) {
      switch (event.kind) {
        case "launch":
          stretchTo(event.who, 1.6)
          break
        case "jump":
          stretchTo(event.who, 1.35)
          break
        case "land":
          stretchTo(event.who, 0.68)
          break
        case "transform":
          parts[event.who].motion.sinceForm = 0
          break
        case "revert":
        case "arrive":
          stretchTo(event.who, 1.4)
          break
        case "block":
          parts.jacob.motion.flash = 1
          break
      }
    },
    draw(scene) {
      alarm.clear()
      drawArm(scene)
      drawOne("jeff", scene)
      drawOne("jacob", scene)
    },
    reset() {
      parts.jeff.motion = atRest()
      parts.jacob.motion = atRest()
    },
  }
}
