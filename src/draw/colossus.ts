import { Container, Graphics } from "pixi.js"
import type { GameEvent } from "@/src/session/events"
import {
  ATTACK_STEPS,
  FIST_DROPS_AT,
  FIST_HEIGHT,
  FIST_LANDS_AT,
  FIST_RAISED,
  FIST_WIDTH,
  THROWS_AT,
  type Attack,
  type Colossus,
} from "@/src/sim/colossus"
import { STEPS_PER_SECOND } from "@/src/sim/pace"
import { PIXEL } from "@/src/sim/units"
import type { World } from "@/src/sim/world"
import { noise } from "./noise"
import { COLORS } from "./palette"
import { drawRock, drawTarget } from "./props"

/** Where he is in the picture. His feet are out of it. */
const STAND = { x: 176, y: 214 }
const LEFT_SHOULDER = { x: -72, y: 96 }
const RIGHT_SHOULDER = { x: 96, y: 92 }
/** For how long he hangs in the air before he notices. */
const NOTICE_SECONDS = 0.9

type Spot = Readonly<{ x: number; y: number }>
type Mood =
  "angry" | "aiming" | "smug" | "dazed" | "sore" | "worried" | "laughing"

const clamp = (value: number) => Math.max(0, Math.min(1, value))
const between = (from: number, to: number, part: number) =>
  from + (to - from) * part

const moodOf = ({ colossus, outcome }: World, isStruck: boolean): Mood => {
  if (outcome && !outcome.isWon) return "laughing"
  if (!colossus) return "angry"
  if (colossus.fallenAt !== null) return "worried"
  if (colossus.dazed > 0) return isStruck ? "dazed" : "sore"
  if (!colossus.attack) return "angry"
  const { kind, since } = colossus.attack
  const isOver = since >= (kind === "fist" ? FIST_LANDS_AT : THROWS_AT)
  return isOver ? "smug" : "aiming"
}

/** A stone with corners that look hewn, and the same ones each time. */
const drawStone = (
  graphics: Graphics,
  { x, y }: Spot,
  width: number,
  height: number,
  seed: number,
  color: number,
) => {
  const corners = Array.from({ length: 9 }, (_, i) => {
    const angle = (i / 9) * Math.PI * 2 + noise(seed, 1)
    const far = 0.9 + noise(seed, i + 2) * 0.22
    // Between an ellipse and a box
    const [cos, sin] = [Math.cos(angle), Math.sin(angle)]
    const box = 1 / Math.max(Math.abs(cos), Math.abs(sin))
    const reach = far * (0.45 + 0.55 * box)
    return [x + cos * reach * (width / 2), y + sin * reach * (height / 2)]
  }).flat()
  graphics
    .poly(corners)
    .fill(color)
    .stroke({ width: 4, color: COLORS.ink, join: "round" })
    .ellipse(x - width * 0.12, y - height * 0.3, width * 0.24, height * 0.08)
    .fill({ color: COLORS.white, alpha: 0.18 })
}

const drawMoss = (graphics: Graphics, x: number, y: number, width: number) => {
  graphics
    .roundRect(x - width / 2, y - 5, width, 11, 5)
    .fill(COLORS.grass)
    .stroke({ width: 3, color: COLORS.ink })
  for (let i = 0; i < width / 14; i += 1) {
    graphics
      .roundRect(x - width / 2 + 5 + i * 13, y, 7, 9 + noise(i, width) * 9, 3)
      .fill(COLORS.grassDark)
  }
}

/** An arm of loose stones, from the shoulder to the hand by way of an elbow. */
const drawArm = (graphics: Graphics, from: Spot, to: Spot, lift: number) => {
  const elbow = {
    x: (from.x + to.x) / 2,
    y: Math.min(from.y, to.y) - lift,
  }
  const length = Math.abs(to.x - from.x) + Math.abs(to.y - from.y)
  const count = Math.max(4, Math.round(length / 44))
  for (let i = 0; i < count; i += 1) {
    const part = i / count
    const at = (a: number, b: number, c: number) =>
      between(between(a, b, part), between(b, c, part), part)
    drawStone(
      graphics,
      { x: at(from.x, elbow.x, to.x), y: at(from.y, elbow.y, to.y) },
      between(58, 40, part),
      between(52, 38, part),
      i + 20,
      i % 2 ? COLORS.rock : COLORS.rockDark,
    )
  }
}

const drawFist = (graphics: Graphics, { x, y }: Spot, turn: number) => {
  const [width, height] = [FIST_WIDTH / PIXEL, FIST_HEIGHT / PIXEL]
  drawStone(graphics, { x, y: y - height / 2 }, width, height, 7, COLORS.rock)
  for (let i = 0; i < 4; i += 1) {
    drawStone(
      graphics,
      { x: x - width * 0.36 + i * width * 0.24, y: y - 15 + turn * (i - 1.5) },
      width * 0.27,
      30,
      i + 40,
      COLORS.rockLight,
    )
  }
  drawMoss(graphics, x, y - height + 6, width * 0.6)
}

const drawEye = (
  graphics: Graphics,
  x: number,
  y: number,
  look: Spot,
  mood: Mood,
  time: number,
) => {
  if (mood === "dazed") {
    graphics.moveTo(x, y)
    for (let i = 1; i < 26; i += 1) {
      const angle = i * 0.55 + time * 7
      graphics.lineTo(
        x + Math.cos(angle) * i * 0.7,
        y + Math.sin(angle) * i * 0.7,
      )
    }
    graphics.stroke({ width: 3.5, color: COLORS.sun, cap: "round" })
    return
  }
  const isWide = mood === "worried" || mood === "aiming"
  const isShut = mood === "laughing" || mood === "sore"
  if (isShut) {
    graphics
      .moveTo(x - 13, y + 5)
      .lineTo(x, y - 6)
      .lineTo(x + 13, y + 5)
      .stroke({ width: 6, color: COLORS.sun, cap: "round", join: "round" })
    return
  }
  const size = isWide ? 20 : 16
  graphics
    .circle(x, y, size + 6)
    .fill({ color: COLORS.shotGlow, alpha: 0.35 })
    .circle(x, y, size)
    .fill(COLORS.sun)
    .stroke({ width: 4, color: COLORS.ink })
    .circle(x + look.x * size * 0.5, y + look.y * size * 0.5, isWide ? 6 : 7.5)
    .fill(COLORS.ink)
}

const drawMouth = (
  graphics: Graphics,
  x: number,
  y: number,
  mood: Mood,
  hits: number,
  time: number,
) => {
  const open = {
    angry: 16,
    aiming: 10,
    smug: 8,
    dazed: 34,
    sore: 14,
    worried: 24,
    laughing: 34 + Math.sin(time * 22) * 9,
  }[mood]
  const width = mood === "sore" || mood === "worried" ? 34 : 92
  graphics
    .roundRect(x - width / 2, y - open / 2, width, open, Math.min(12, open / 2))
    .fill(COLORS.void)
    .stroke({ width: 4, color: COLORS.ink })
  if (width < 60) return
  for (let i = 0; i < 5; i += 1) {
    // He loses one each time.
    if ((i * 2 + 1) % 5 < hits) continue
    const height = Math.min(open * 0.55, 15)
    graphics
      .rect(x - width / 2 + 6 + i * 17, y - open / 2, 13, height)
      .fill(COLORS.jacobHat)
  }
  if (mood === "aiming" || mood === "dazed") {
    // It helps him to think.
    graphics
      .roundRect(x + 14, y + open / 2 - 7, 22, 21 + Math.sin(time * 9) * 3, 10)
      .fill(COLORS.shot)
      .stroke({ width: 3.5, color: COLORS.ink })
  }
}

/** A piece of the castle that he got up under. It has seen better days. */
const drawCrown = (graphics: Graphics, hits: number) => {
  const top = -104
  graphics
    .rect(-58, top, 116, 34)
    .fill(COLORS.metalLight)
    .stroke({ width: 4, color: COLORS.ink })
  for (let i = 0; i < 4; i += 1) {
    if ((i * 3 + 2) % 4 < hits) continue
    graphics
      .rect(-58 + i * 31, top - 20, 22, 22)
      .fill(COLORS.metalLight)
      .stroke({ width: 4, color: COLORS.ink })
  }
  graphics
    .roundRect(-9, top + 9, 18, 25, 9)
    .fill(COLORS.void)
    .stroke({ width: 3, color: COLORS.ink })
}

const drawCracks = (graphics: Graphics, hits: number) => {
  for (let i = 0; i < hits * 3; i += 1) {
    let x = -70 + noise(i, 60) * 140
    let y = -50 + noise(i, 61) * 200
    graphics.moveTo(x, y)
    for (let j = 0; j < 4; j += 1) {
      x += (noise(i, j + 62) - 0.5) * 30
      y += 8 + noise(i, j + 70) * 12
      graphics.lineTo(x, y)
    }
    graphics.stroke({ width: 3.5, color: COLORS.ink, join: "round" })
  }
}

const drawStars = (graphics: Graphics, time: number) => {
  for (let i = 0; i < 5; i += 1) {
    const angle = time * 4 + (i * Math.PI * 2) / 5
    const depth = 0.75 + Math.sin(angle) * 0.25
    graphics
      .star(Math.cos(angle) * 104, -128 + Math.sin(angle) * 22, 5, 15 * depth)
      .fill(COLORS.jeffHat)
      .stroke({ width: 3, color: COLORS.ink })
  }
}

/** Broken pillars and arches behind it all, where he comes through. */
const drawRuins = (length: number, floor: number): Graphics => {
  const graphics = new Graphics()
  const color = COLORS.hills[2]
  for (let i = 0; i * 230 < length; i += 1) {
    const x = i * 230 + noise(i, 80) * 90
    const height = 170 + noise(i, 81) * 210
    const width = 44 + noise(i, 82) * 16
    graphics
      .poly([
        x,
        floor,
        x,
        floor - height,
        x + width * 0.4,
        floor - height + 18,
        x + width * 0.6,
        floor - height - 12,
        x + width,
        floor - height + 26,
        x + width,
        floor,
      ])
      .fill(color)
      .rect(x - 8, floor - height * 0.55, width + 16, 14)
      .fill(COLORS.hills[1])
    for (let y = 40; y < height - 40; y += 38) {
      graphics
        .rect(x + 5, floor - y, width - 10, 3)
        .fill({ color: COLORS.ink, alpha: 0.35 })
    }
    if (noise(i, 83) < 0.45) continue
    // An arch that no longer gets to the next one
    graphics
      .moveTo(x + width, floor - height + 40)
      .quadraticCurveTo(
        x + width + 70,
        floor - height - 40,
        x + width + 120,
        floor - height + 6,
      )
      .stroke({ width: 26, color })
  }
  return graphics
}

export type ColossusView = Readonly<{
  /** The ruins and himself, behind the level. */
  behind: Container
  /** His fist and his warnings, over the level and in its places. */
  front: Graphics
  react: (event: GameEvent) => void
  draw: (
    world: World,
    /** How far it is on the way to this world, from 0 to 1. */
    alpha: number,
    /** In pixels. */
    camera: number,
    time: number,
    delta: number,
  ) => void
  reset: () => void
}>

export const createColossusView = (
  /** Where the view begins in the picture. */
  edge: number,
  length: number,
  height: number,
): ColossusView => {
  const behind = new Container()
  const front = new Graphics()
  const body = new Graphics()
  const ruins = drawRuins(length, height)
  behind.addChild(ruins, body)
  /** Whether it was the ruins that dazed him last, and not only the shield. */
  let isStruck = false
  /** From 1, as something comes down on him or he strikes, to 0. */
  let jolt = 0
  /** Where he looks, which takes him a moment. */
  let look = { x: 1, y: 0.3 }

  const drawAttack = (
    { kind, at, since }: Attack,
    alpha: number,
    shoulder: Spot,
    time: number,
  ) => {
    const now = since - 1 + alpha
    const [x, floor] = [at.x / PIXEL, at.y / PIXEL]
    if (kind === "throw") {
      if (now >= THROWS_AT) return
      const urgency = clamp(now / THROWS_AT)
      // Arrows from behind, along where it will go
      for (let i = 0; i < 7; i += 1) {
        const run = (time * 1.7 + i / 7) % 1
        const left = shoulder.x + 20 + run * 380
        front
          .poly([
            left,
            floor - 60,
            left + 20,
            floor - 40,
            left,
            floor - 20,
            left + 8,
            floor - 40,
          ])
          .fill({
            color: COLORS.shot,
            alpha: (1 - run) * (0.4 + urgency * 0.6),
          })
      }
      return
    }
    const aimed = clamp(now / FIST_DROPS_AT)
    const isDown = now >= FIST_LANDS_AT
    const raised = FIST_RAISED / PIXEL
    const down = clamp((now - FIST_DROPS_AT) / (FIST_LANDS_AT - FIST_DROPS_AT))
    const back = clamp((now - ATTACK_STEPS + 24) / 24)
    if (!isDown) {
      front
        .rect(x - 44, floor - raised, 88, raised)
        .fill({ color: COLORS.shot, alpha: 0.06 + aimed * 0.12 })
      drawTarget(front, x, floor, 46, aimed, time)
    }
    const shake = isDown ? 0 : Math.sin(time * 46) * aimed * 4
    // It comes out of his shoulder as he begins, and goes back there.
    const out = clamp(now / 26) * (1 - back)
    const hand = {
      x: between(shoulder.x, x, out) + shake,
      y: between(
        shoulder.y,
        floor - raised * (1 - down) - (isDown ? 0 : Math.sin(aimed * 3) * 26),
        out,
      ),
    }
    drawArm(front, shoulder, { x: hand.x, y: hand.y - 60 }, 70 * out + 10)
    drawFist(front, hand, isDown && back === 0 ? Math.sin(time * 18) * 1.5 : 0)
  }

  const drawBody = (
    world: World,
    colossus: Colossus,
    alpha: number,
    time: number,
  ) => {
    const { attack, hits, fallenAt } = colossus
    const mood = moodOf(world, isStruck)
    const breath = Math.sin(time * 3.2) * 5
    drawStone(body, { x: 4, y: 190 + breath }, 268, 330, 3, COLORS.rockDark)
    drawStone(body, { x: 10, y: 140 + breath }, 208, 178, 4, COLORS.rock)
    drawMoss(body, 74, 58 + breath, 88)
    drawMoss(body, -74, 62 + breath, 70)

    const since = attack ? attack.since - 1 + alpha : 0
    const isThrowing = attack?.kind === "throw" && since < THROWS_AT + 14
    const isStriking = attack?.kind === "fist"
    if (isThrowing) {
      const swing = clamp((since - THROWS_AT + 8) / 14)
      const hand = {
        x: between(-40, 60, swing),
        y: between(-150, 150, swing) - clamp(since / 20) * 20,
      }
      drawArm(body, LEFT_SHOULDER, hand, 40)
      if (since < THROWS_AT) {
        drawRock(body, hand.x, hand.y - 34, 1.7, time * 0.6, true)
      }
    } else {
      const wave = fallenAt !== null ? Math.sin(time * 24) * 40 : breath
      drawArm(body, LEFT_SHOULDER, { x: -104, y: 190 + wave * 2 }, 0)
    }
    if (!isStriking) {
      const isUp = fallenAt !== null || mood === "sore"
      const wave = isUp ? Math.sin(time * 26) * 14 : breath
      const hand = isUp ? { x: 150, y: 30 + wave } : { x: 142, y: 206 + wave }
      drawArm(body, RIGHT_SHOULDER, hand, 0)
      drawStone(
        body,
        hand,
        62,
        56,
        7,
        mood === "sore" ? COLORS.shot : COLORS.rock,
      )
    }

    const head = { x: 22 + look.x * 7, y: -20 + breath * 0.6 + look.y * 6 }
    const tilt = mood === "dazed" ? Math.sin(time * 5) * 9 : 0
    drawStone(
      body,
      { x: head.x + tilt, y: head.y },
      186,
      152,
      5,
      COLORS.rockLight,
    )
    const context = new Graphics()
    context.position.set(head.x + tilt, head.y)
    drawCrown(context, hits.length)
    drawCracks(context, hits.length)
    for (const side of [-1, 1]) {
      drawEye(context, 14 + side * 34, -18, look, mood, time)
      const isAngry = mood === "angry" || mood === "smug" || mood === "aiming"
      const lift = mood === "worried" ? -18 : mood === "aiming" ? -6 : 0
      const slant = isAngry ? side * 9 : side * -8
      context
        .moveTo(14 + side * 14, -38 + lift + slant * side * 0.9)
        .lineTo(14 + side * 58, -38 + lift - slant * side * 0.9)
        .stroke({ width: 17, color: COLORS.ink, cap: "round" })
        .moveTo(14 + side * 14, -38 + lift + slant * side * 0.9)
        .lineTo(14 + side * 58, -38 + lift - slant * side * 0.9)
        .stroke({ width: 10, color: COLORS.grass, cap: "round" })
    }
    drawMouth(context, 16, 36, mood, hits.length, time)
    if (mood === "dazed") drawStars(context, time)
    return context
  }

  let head: Graphics | null = null
  return {
    behind,
    front,
    react(event) {
      if (event.kind === "ruin") {
        isStruck = true
        jolt = 1
      }
      if (event.kind === "block") isStruck = false
      if (event.kind === "slam") jolt = 0.4
    },
    draw(world, alpha, camera, time, delta) {
      front.clear()
      body.clear()
      head?.destroy()
      head = null
      const { colossus, players, step } = world
      ruins.x = edge - camera
      if (!colossus) return
      jolt = Math.max(0, jolt - delta * 1.6)
      const middle = {
        x: (players.jeff.x + players.jacob.x) / 2 / PIXEL - camera + edge,
        y: (players.jeff.y + players.jacob.y) / 2 / PIXEL,
      }
      const seen = { x: middle.x - STAND.x - 40, y: middle.y - STAND.y }
      const far = Math.max(1, Math.abs(seen.x) + Math.abs(seen.y))
      const follow = Math.min(1, delta * 6)
      const since =
        colossus.fallenAt === null
          ? 0
          : (step - colossus.fallenAt) / STEPS_PER_SECOND
      const isFalling = colossus.fallenAt !== null
      // At first he doesn't notice. Then he looks down.
      const wanted = isFalling
        ? { x: since < NOTICE_SECONDS / 2 ? 0 : 0.2, y: since < 0.3 ? 0 : 1 }
        : { x: seen.x / far, y: seen.y / far }
      look = {
        x: look.x + (wanted.x - look.x) * follow,
        y: look.y + (wanted.y - look.y) * follow,
      }
      const drop = Math.max(0, since - NOTICE_SECONDS)
      body.visible = drop < 2
      if (!body.visible) return
      const stand = {
        x: STAND.x + Math.sin(time * 1.6) * 5 - jolt * 16,
        y: STAND.y + jolt * 34 + drop * drop * 900,
      }
      body.position.set(stand.x, stand.y)
      body.rotation = Math.sin(time * 1.6) * 0.02 + drop * 0.25
      head = drawBody(world, colossus, alpha, time)
      body.addChild(head)
      if (colossus.attack) {
        const shoulder = {
          x: stand.x + RIGHT_SHOULDER.x - edge + camera,
          y: stand.y + RIGHT_SHOULDER.y,
        }
        drawAttack(colossus.attack, alpha, shoulder, time)
      }
    },
    reset() {
      jolt = 0
      isStruck = false
    },
  }
}
