import { Container, FillGradient, Graphics } from "pixi.js"
import { noise } from "./noise"
import { COLORS } from "./palette"

const sky = (width: number, height: number): Graphics => {
  const gradient = new FillGradient({
    type: "linear",
    start: { x: 0, y: 0 },
    end: { x: 0, y: 1 },
    textureSpace: "local",
    colorStops: [
      { offset: 0, color: COLORS.skyTop },
      { offset: 0.5, color: COLORS.skyMiddle },
      { offset: 1, color: COLORS.skyBottom },
    ],
  })
  const graphics = new Graphics().rect(0, 0, width, height).fill(gradient)
  for (let i = 0; i < 60; i += 1) {
    const size = 0.6 + noise(i, 3) * 1.4
    graphics
      .circle(noise(i, 1) * width, noise(i, 2) * height * 0.45, size)
      .fill({ color: COLORS.white, alpha: 0.2 + noise(i, 4) * 0.6 })
  }
  const sun = { x: width * 0.72, y: height * 0.56 }
  for (const [radius, alpha] of [
    [120, 0.08],
    [88, 0.14],
    [60, 1],
  ]) {
    graphics.circle(sun.x, sun.y, radius).fill({ color: COLORS.sun, alpha })
  }
  return graphics
}

const hills = (length: number, height: number, layer: number): Graphics => {
  const base = height * (0.56 + layer * 0.12)
  const graphics = new Graphics().moveTo(0, height)
  for (let x = 0; x <= length + 16; x += 16) {
    const y =
      base +
      Math.sin(x / (150 - layer * 25) + layer * 2) * 34 +
      Math.sin(x / (57 - layer * 8) + layer) * 13
    graphics.lineTo(x, y)
  }
  return graphics
    .lineTo(length + 16, height)
    .closePath()
    .fill(COLORS.hills[layer])
}

/** A piece of the world that has come loose. */
const rock = (size: number, seed: number): Graphics => {
  const points = Array.from({ length: 7 }, (_, i) => {
    const angle = (i / 7) * Math.PI * 2
    const radius = size * (0.7 + noise(seed, i) * 0.4)
    return { x: Math.cos(angle) * radius, y: Math.sin(angle) * radius * 0.7 }
  })
  return new Graphics()
    .poly(points)
    .fill(COLORS.rock)
    .ellipse(0, -size * 0.45, size * 0.75, size * 0.2)
    .fill(COLORS.grassDark)
}

/** How much slower than the level each layer of hills goes by. */
const HILL_SPEEDS = [0.08, 0.2, 0.38]
const ROCK_SPEED = 0.28

export type Backdrop = Readonly<{
  container: Container
  /** Times are in seconds, and places in pixels. */
  draw: (camera: number, time: number) => void
}>

/** What lies behind the level. `length` is how far the view can go. */
export const createBackdrop = (
  width: number,
  height: number,
  length: number,
): Backdrop => {
  const container = new Container()
  const layers = HILL_SPEEDS.map((speed, layer) =>
    hills(width + length * speed, height, layer),
  )
  const count = Math.ceil((width + length * ROCK_SPEED) / 260)
  const rocks = Array.from({ length: count }, (_, i) => ({
    x: (i + noise(i, 7)) * 260,
    y: height * (0.14 + noise(i, 8) * 0.24),
    graphics: rock(16 + noise(i, 9) * 22, i),
  }))
  container.addChild(
    sky(width, height),
    layers[0],
    ...rocks.map(({ graphics }) => graphics),
    layers[1],
    layers[2],
  )
  return {
    container,
    draw(camera, time) {
      layers.forEach((layer, i) => (layer.x = -camera * HILL_SPEEDS[i]))
      rocks.forEach(({ graphics, x, y }, i) => {
        graphics.x = x - camera * ROCK_SPEED
        graphics.y = y + Math.sin(time * 0.8 + i * 1.7) * 9
        graphics.rotation = Math.sin(time * 0.4 + i) * 0.12
      })
    },
  }
}
