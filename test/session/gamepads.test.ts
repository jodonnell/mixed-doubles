import { describe, expect, it } from "vitest"
import { readGamepads } from "@/src/session/gamepads"
import { NO_BUTTONS } from "@/src/sim/buttons"

/** A gamepad with some buttons down, by their place in the standard layout. */
const pad = (down: readonly number[], stick = 0) =>
  ({
    connected: true,
    axes: [stick, 0],
    buttons: Array.from({ length: 17 }, (_, i) => ({
      pressed: down.includes(i),
    })),
  }) as unknown as Gamepad

describe("gamepads", () => {
  it("do nothing if there are none", () => {
    expect(readGamepads([null, null])).toEqual({
      jeff: NO_BUTTONS,
      jacob: NO_BUTTONS,
    })
  })

  it("give the first to Jeff and the second to Jacob", () => {
    const { jeff, jacob } = readGamepads([pad([0]), null, pad([], 1)])
    expect(jeff).toEqual({ ...NO_BUTTONS, jump: true })
    expect(jacob).toEqual({ ...NO_BUTTONS, right: true })
  })

  it("give a single one to Jacob, as Jeff has the better keys", () => {
    const { jeff, jacob } = readGamepads([pad([2, 5])])
    expect(jeff).toEqual(NO_BUTTONS)
    expect(jacob).toEqual({ ...NO_BUTTONS, transform: true, grab: true })
  })

  it("don't run by themselves when the stick isn't quite in the middle", () => {
    expect(readGamepads([pad([], 0.15)]).jacob).toEqual(NO_BUTTONS)
  })
})
