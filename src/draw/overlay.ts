import { Container, Graphics } from "pixi.js"
import { COLORS } from "./palette"
import { board, line, words } from "./words"

const IRIS_SECONDS = 0.45

type Popup = { item: Container; age: number }

export type Overlay = Readonly<{
  container: Container
  /** Words that jump up at a place in the picture, and fade. */
  popUp: (text: string, color: number, x: number, y: number) => void
  /** Opens the picture from a point, as the game starts over. */
  openFrom: (x: number, y: number) => void
  draw: (
    delta: number,
    time: number,
    shown: Readonly<{
      isWaiting: boolean
      isPaused: boolean
      isReplay: boolean
    }>,
  ) => void
}>

/** What lies over the picture and isn't a part of the world. */
export const createOverlay = (width: number, height: number): Overlay => {
  const container = new Container()
  const popups = new Container()
  const iris = new Graphics()

  const prompt = board([line("Press any key to run", 20)], COLORS.jeffHat)
  prompt.position.set(width / 2, 318)
  const pause = new Container()
  const paused = words("Paused", 60, COLORS.jeffHat, 10)
  paused.anchor.set(0.5)
  paused.position.set(width / 2, height * 0.36)
  const help = board(
    [
      line("[P] go on   [R] checkpoint   [T] start over", 18),
      line("[Esc] menu   [M] sound", 18),
    ],
    COLORS.white,
  )
  help.position.set(width / 2, height * 0.36 + 154)
  pause.addChild(
    new Graphics()
      .rect(0, 0, width, height)
      .fill({ color: COLORS.void, alpha: 0.7 }),
    paused,
    help,
  )

  /** Bars as in a film, so that nobody thinks they are still playing. */
  const replay = new Container()
  const label = words("REPLAY", 24, COLORS.white, 6)
  label.position.set(width - label.width - 24, height - 38)
  const dot = new Graphics().circle(0, 0, 8).fill(COLORS.shot)
  dot.position.set(width - label.width - 44, height - 22)
  replay.addChild(
    new Graphics()
      .rect(0, 0, width, 30)
      .rect(0, height - 44, width, 44)
      .fill(COLORS.void),
    label,
    dot,
  )

  container.addChild(replay, popups, prompt, iris, pause)

  let shown: Popup[] = []
  let opened = IRIS_SECONDS
  let from = { x: width / 2, y: height / 2 }

  return {
    container,
    popUp(text, color, x, y) {
      const item = words(text, 34, color, 9)
      item.anchor.set(0.5)
      item.position.set(Math.max(140, Math.min(width - 140, x)), y)
      popups.addChild(item)
      shown.push({ item, age: 0 })
    },
    openFrom(x, y) {
      from = { x, y }
      opened = 0
    },
    draw(delta, time, { isWaiting, isPaused, isReplay }) {
      shown = shown.filter((popup) => {
        popup.age += delta
        const { item, age } = popup
        item.y -= delta * 46
        item.alpha = Math.min(1, (1.2 - age) * 3)
        const part = Math.min(1, age / 0.18)
        item.scale.set(part + Math.sin(part * Math.PI) * 0.6)
        item.rotation = Math.sin(age * 14) * 0.06 * (1 - part * 0.6)
        if (age < 1.2) return true
        item.destroy()
        return false
      })
      prompt.visible = isWaiting
      prompt.scale.set(1 + Math.sin(time * 5) * 0.03)
      pause.visible = isPaused
      replay.visible = isReplay
      dot.visible = time % 1 < 0.6

      opened = Math.min(IRIS_SECONDS, opened + delta)
      iris.visible = opened < IRIS_SECONDS
      if (!iris.visible) return
      const part = opened / IRIS_SECONDS
      iris
        .clear()
        .rect(0, 0, width, height)
        .fill(COLORS.void)
        .circle(from.x, from.y, 30 + part * part * width)
        .cut()
    },
  }
}
