import { parseLevel, type Level } from "@/src/sim/level"
import { NO_BUTTONS, type Buttons } from "@/src/sim/buttons"
import { createWorld, stepWorld, type World } from "@/src/sim/world"

/** The buttons that each player holds. Those that are missing aren't held. */
export type Held = Readonly<{
  jeff?: Partial<Buttons>
  jacob?: Partial<Buttons>
}>

/** A level, and its world as it goes on. If it is only drawn, it scrolls only if told to. */
export const play = (
  drawn: readonly string[] | Level,
  scrollSpeed = 0,
  checkpoint: number | null = null,
) => {
  const level: Level = "rows" in drawn ? drawn : parseLevel(drawn, scrollSpeed)
  let world: World = createWorld(level, checkpoint)
  const step = (held: Held = {}) => {
    world = stepWorld(level, world, {
      jeff: { ...NO_BUTTONS, ...held.jeff },
      jacob: { ...NO_BUTTONS, ...held.jacob },
    })
  }
  return {
    level,
    get world() {
      return world
    },
    step,
    /** Holds the buttons for a number of steps. */
    hold(steps: number, held: Held = {}) {
      for (let i = 0; i < steps; i += 1) step(held)
    },
    /** Holds the buttons until something is so, which must be within ten seconds. */
    until(isSo: (world: World) => boolean, held: Held = {}) {
      for (let i = 0; i < 600; i += 1) {
        if (isSo(world)) return
        step(held)
      }
      throw new Error("It didn't happen within 600 steps")
    },
  }
}
