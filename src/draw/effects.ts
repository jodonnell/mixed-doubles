import { Graphics } from "pixi.js"
import type { GameEvent } from "@/src/session/events"
import { PIXEL } from "@/src/sim/units"
import type { Who, World } from "@/src/sim/world"
import { COLORS } from "./palette"

type Particle = {
  x: number
  y: number
  speedX: number
  speedY: number
  gravity: number
  size: number
  color: number
  /** Seconds that are left, and that there were at first. */
  left: number
  life: number
}

type Burst = Readonly<{
  x: number
  y: number
  count: number
  colors: readonly number[]
  /** In pixels a second. */
  speed: number
  size?: number
  life?: number
  gravity?: number
  /** Which way they go, and how far from that at most. All ways if missing. */
  angle?: number
  spread?: number
}>

export type Effects = Readonly<{
  /** Lies over the level, in its own places. */
  graphics: Graphics
  react: (event: GameEvent, world: World) => void
  /** Returns how far the view is shaken off its place. */
  draw: (delta: number) => { x: number; y: number }
  reset: () => void
}>

const UP = -Math.PI / 2
const CONFETTI = [
  COLORS.jeff,
  COLORS.jacob,
  COLORS.grass,
  COLORS.jeffHat,
  COLORS.voidGlow,
]
/** What is thrown up can't be more than this, however much goes on. */
const MOST = 400

/** Dust, sparks and shaking. Being only for show, they may differ each time. */
export const createEffects = (): Effects => {
  const graphics = new Graphics()
  let particles: Particle[] = []
  let shake = 0
  const isCalm = window.matchMedia("(prefers-reduced-motion: reduce)")

  const burst = ({
    x,
    y,
    count,
    colors,
    speed,
    size = 5,
    life = 0.45,
    gravity = 0,
    angle = 0,
    spread = Math.PI,
  }: Burst) => {
    for (let i = 0; i < count; i += 1) {
      const way = angle + (Math.random() * 2 - 1) * spread
      const fast = speed * (0.4 + Math.random() * 0.6)
      const lasts = life * (0.6 + Math.random() * 0.4)
      particles.push({
        x,
        y,
        speedX: Math.cos(way) * fast,
        speedY: Math.sin(way) * fast,
        gravity,
        size: size * (0.5 + Math.random() * 0.5),
        color: colors[i % colors.length],
        left: lasts,
        life: lasts,
      })
    }
    particles = particles.slice(-MOST)
  }
  const colorsOf = (who: Who) => [COLORS[who], COLORS.white]

  return {
    graphics,
    react(event, { camera, players }) {
      const feet = (who: Who) => ({
        x: players[who].x / PIXEL,
        y: players[who].y / PIXEL,
      })
      const body = (who: Who) => {
        const { x, y } = feet(who)
        return { x, y: y - 20 }
      }
      switch (event.kind) {
        case "jump":
        case "land":
          burst({
            ...feet(event.who),
            count: event.kind === "jump" ? 6 : 10,
            colors: [COLORS.white, COLORS.dirtLight],
            speed: 110,
            angle: UP,
            spread: 1.5,
            gravity: 200,
          })
          break
        case "transform":
        case "revert":
          burst({
            ...body(event.who),
            count: 14,
            colors: colorsOf(event.who),
            speed: 210,
            size: 7,
            life: 0.35,
          })
          break
        case "arrive":
          burst({
            ...body(event.who),
            count: 12,
            colors: [COLORS.jeffHat, COLORS.white],
            speed: 190,
          })
          shake = Math.max(shake, 3)
          break
        case "clutch":
          burst({
            ...body(event.who),
            count: 24,
            colors: [COLORS.jeffHat, COLORS.white, COLORS[event.who]],
            speed: 340,
            size: 7,
            life: 0.7,
          })
          break
        case "smash":
          burst({
            x: event.at.x / PIXEL,
            y: event.at.y / PIXEL,
            count: 12,
            colors: [COLORS.wood, COLORS.woodDark, COLORS.shot],
            speed: 420,
            size: 12,
            life: 0.9,
            gravity: 900,
          })
          shake = Math.max(shake, 12)
          break
        case "launch":
          burst({
            ...feet(event.who),
            count: 18,
            colors: [COLORS.jeffHat, COLORS.white],
            speed: 260,
            angle: UP,
            spread: 0.9,
          })
          shake = Math.max(shake, 4)
          break
        case "slam":
          for (const side of [-1, 1]) {
            burst({
              x: event.at.x / PIXEL + side * 40,
              y: event.at.y / PIXEL,
              count: 16,
              colors: [COLORS.dirtLight, COLORS.rock, COLORS.white],
              speed: 420,
              size: 12,
              life: 0.6,
              gravity: 700,
              angle: side > 0 ? -0.5 : Math.PI + 0.5,
              spread: 0.5,
            })
          }
          shake = Math.max(shake, 13)
          break
        case "ruin":
          burst({
            x: camera / PIXEL + 100,
            y: -20,
            count: 90,
            colors: [COLORS.metalLight, COLORS.rockLight, COLORS.dirtLight],
            speed: 330,
            size: 26,
            life: 1.5,
            gravity: 1000,
          })
          shake = 18
          break
        case "plunge":
          shake = Math.max(shake, 8)
          break
        case "shatter":
          burst({
            x: event.at.x / PIXEL,
            y: event.at.y / PIXEL,
            count: 14,
            colors: [COLORS.rock, COLORS.dirtLight, COLORS.metalLight],
            speed: 260,
            size: 11,
            life: 0.6,
            gravity: 900,
            angle: UP,
            spread: 1.3,
          })
          shake = Math.max(shake, 3)
          break
        case "crumble":
          burst({
            x: event.at.x / PIXEL,
            y: event.at.y / PIXEL,
            count: 14,
            colors: [COLORS.rock, COLORS.dirtLight, COLORS.dirtDark],
            speed: 130,
            size: 13,
            life: 1,
            gravity: 900,
          })
          break
        case "fire":
          shake = Math.max(shake, 2)
          break
        case "block":
          burst({
            x: event.at.x / PIXEL - 16,
            y: event.at.y / PIXEL,
            count: 22,
            colors: [COLORS.shotGlow, COLORS.jeffHat, COLORS.white],
            speed: 380,
            angle: 0,
            spread: 1.3,
            gravity: 700,
          })
          shake = Math.max(shake, 6)
          break
        case "lose": {
          const isHit = !["edge", "fall", "spikes"].includes(event.how)
          shake = 14
          burst({
            ...body(event.who),
            y: Math.min(body(event.who).y, 520),
            count: 40,
            colors: isHit
              ? [COLORS.shot, COLORS.shotGlow, COLORS.white]
              : [COLORS.voidGlow, COLORS[event.who]],
            speed: 420,
            size: 8,
            life: 0.9,
            gravity: 500,
            angle: event.how === "edge" ? 0 : UP,
            spread: isHit ? Math.PI : 0.9,
          })
          break
        }
        case "win":
          for (let i = 0; i < 6; i += 1) {
            burst({
              x: camera / PIXEL + 80 + i * 160,
              y: -10,
              count: 40,
              colors: CONFETTI,
              speed: 260,
              size: 9,
              life: 3.2,
              gravity: 170,
            })
          }
          break
      }
    },
    draw(delta) {
      graphics.clear()
      particles = particles.filter((particle) => {
        particle.left -= delta
        particle.speedY += particle.gravity * delta
        particle.x += particle.speedX * delta
        particle.y += particle.speedY * delta
        return particle.left > 0
      })
      for (const { x, y, size, color, left, life } of particles) {
        graphics
          .circle(x, y, size * Math.min(1, (left / life) * 1.6))
          .fill(color)
      }
      shake = Math.max(0, shake - delta * 32)
      const amount = isCalm.matches ? 0 : shake
      return {
        x: (Math.random() * 2 - 1) * amount,
        y: (Math.random() * 2 - 1) * amount,
      }
    },
    reset() {
      particles = []
      shake = 0
    },
  }
}
