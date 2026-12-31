import { expect, it } from "vitest"
import { createRecord } from "@/src/session/record"

const storage = () => {
  const items = new Map<string, string>()
  return {
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => void items.set(key, value),
  }
}

it("keeps the fastest win, also for the next time", () => {
  const kept = storage()
  const record = createRecord(kept, 0)
  expect(record.best()).toBeNull()
  expect(record.offer(900)).toBe(true)
  expect(record.offer(1000)).toBe(false)
  expect(record.offer(800)).toBe(true)
  expect(createRecord(kept, 0).best()).toBe(800)
})

it("does without if the browser keeps nothing", () => {
  const refuse = () => {
    throw new Error("Refused")
  }
  const record = createRecord({ getItem: refuse, setItem: refuse }, 0)
  expect(record.offer(900)).toBe(true)
  expect(record.best()).toBe(900)
})
