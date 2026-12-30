import { describe, expect, it } from "vitest"
import { NOTES_PER_BAR, notesAt, TUNE_LENGTH } from "@/src/sound/tune"

const all = (tension: number) =>
  Array.from({ length: TUNE_LENGTH }, (_, i) => notesAt(i, tension)).flat()

describe("the tune", () => {
  it("goes round without end", () => {
    expect(notesAt(TUNE_LENGTH + 3, 0.5)).toEqual(notesAt(3, 0.5))
  })

  it("has more going on the closer the void is", () => {
    expect(all(0).length).toBeGreaterThan(0)
    expect(all(0.5).length).toBeGreaterThan(all(0).length)
    expect(all(1).length).toBeGreaterThan(all(0.5).length)
  })

  it("has a melody that fits the chord at the start of every bar", () => {
    for (let i = 0; i < TUNE_LENGTH; i += NOTES_PER_BAR) {
      const names = (part: string) =>
        Array.from({ length: NOTES_PER_BAR }, (_, at) => notesAt(i + at, 1))
          .flat()
          .filter((note) => note.part === part)
          .map(({ pitch }) => (pitch + 48) % 12)
      expect(names("pluck")).toContain(names("lead")[0])
    }
  })

  it("stays in A minor, with the sharp seventh that leads back to it", () => {
    const scale = [0, 2, 3, 5, 7, 8, 10, 11]
    for (const { part, pitch } of all(1)) {
      if (part === "lead") expect(scale).toContain(pitch % 12)
    }
  })

  it("starts every bar with the bass, to be danced to", () => {
    for (let i = 0; i < TUNE_LENGTH; i += NOTES_PER_BAR) {
      expect(notesAt(i, 0).map(({ part }) => part)).toContain("bass")
    }
  })
})
