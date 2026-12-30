import { Container } from "pixi.js"
import { COLORS } from "./palette"
import { words } from "./words"

const COLORS_IN_TURN = [COLORS.jeff, COLORS.jacob, COLORS.jeffHat]

export type Logo = Readonly<{
  container: Container
  draw: (time: number) => void
}>

/** The game's name. Its letters can't keep still, and now and then one flips over. */
export const createLogo = (): Logo => {
  const container = new Container()
  let x = 0
  const letters = [..."SHAPE HAPPENS"].flatMap((letter, i) => {
    if (letter === " ") {
      x += 26
      return []
    }
    const item = words(letter, 64, COLORS_IN_TURN[i % 3], 12)
    item.anchor.set(0.5)
    item.x = x + item.width / 2
    x += item.width - 8
    container.addChild(item)
    return [item]
  })
  container.pivot.x = x / 2
  return {
    container,
    draw(time) {
      letters.forEach((letter, i) => {
        letter.y = Math.sin(time * 2.6 + i * 0.55) * 5
        letter.rotation = Math.sin(time * 1.7 + i * 1.3) * 0.07
        // Each in its turn
        const turn = (time * 1.6 + letters.length - i) % (letters.length * 1.5)
        letter.scale.x = turn < 1 ? Math.cos(turn * Math.PI * 2) : 1
      })
    },
  }
}
