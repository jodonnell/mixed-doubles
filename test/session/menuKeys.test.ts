import { expect, it } from "vitest"
import { createPadMoves, moveOfKey } from "@/src/session/menuKeys"

const FRAME = 1 / 60
const pad = (down: readonly number[], axes = [0, 0]) =>
  ({
    axes,
    buttons: Array.from({ length: 17 }, (_, i) => ({
      pressed: down.includes(i),
    })),
  }) as unknown as Gamepad

it("knows the keys of both players", () => {
  expect(moveOfKey("KeyS")).toBe("down")
  expect(moveOfKey("ArrowDown")).toBe("down")
  expect(moveOfKey("KeyQ")).toBeNull()
})

it("takes the cross and the stick of any gamepad", () => {
  expect(createPadMoves()([null, pad([13])], FRAME)).toEqual(["down"])
  expect(createPadMoves()([pad([], [0.2, -0.9])], FRAME)).toEqual(["up"])
  expect(createPadMoves()([pad([], [0.2, 0.2])], FRAME)).toEqual([])
})

it("presses once for each press", () => {
  const read = createPadMoves()
  expect(read([pad([0])], FRAME)).toEqual(["press"])
  for (let i = 0; i < 200; i += 1) {
    expect(read([pad([0])], FRAME)).toEqual([])
  }
  read([pad([])], FRAME)
  expect(read([pad([0])], FRAME)).toEqual(["press"])
})

it("goes on while a direction is held, after a while", () => {
  const read = createPadMoves()
  read([pad([13])], FRAME)
  expect(read([pad([13])], FRAME)).toEqual([])
  let count = 0
  for (let i = 0; i < 120; i += 1) count += read([pad([13])], FRAME).length
  expect(count).toBeGreaterThan(3)
})
