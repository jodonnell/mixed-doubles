/*
 * The music, as sixteenth notes of a tune that goes round. Its parts come in one
 * by one as the void gets closer.
 */

export const NOTES_PER_BAR = 16

type Part = "bass" | "pluck" | "lead" | "kick" | "snare" | "hat"
type Note = Readonly<{
  part: Part
  /** In half steps above the A below middle C. Drums have none. */
  pitch: number
}>

/** A bar for each chord: A minor, F, C and G, and then a turn by way of E. */
const CHORDS = [
  [0, 3, 7],
  [-4, 0, 3],
  [3, 7, 10],
  [-2, 2, 5],
  [0, 3, 7],
  [-4, 0, 3],
  [-7, -4, 0],
  [-5, -1, 2],
]

export const TUNE_LENGTH = CHORDS.length * NOTES_PER_BAR

/** One mark for each sixteenth: a digit is a note of the chord, and `x` a beat. */
const PATTERNS = {
  bass: "0..0..0.0..0.10.",
  pluck: "0.1.2.1.0.2.1.2.",
  fastPluck: "0121201201212012",
  kick: "x...x...x...x...",
  snare: "....x.......x..x",
  hat: "..x...x...x...x.",
  fastHat: "x.xxx.xxx.xxx.xx",
}

/** A bar each. A dot is a rest, and letters are half steps: `a` is none. */
const LEAD = [
  "m...k...h...i.h.",
  "d.......f.d.c...",
  "h...k...m...k.h.",
  "f.......c.d.f...",
  "p...o...m.k.m...",
  "i...h...d.......",
  "f...i...m...k.i.",
  "h.......l.h.c...",
]

const letterPitch = (letter: string) => letter.charCodeAt(0) - "a".charCodeAt(0)

/** From how much tension each part plays, from 0 to 1. */
const JOINS = { drums: 0.12, lead: 0.3, fast: 0.65 }

/** What starts at a sixteenth. */
export const notesAt = (index: number, tension: number): Note[] => {
  const at = index % TUNE_LENGTH
  const bar = Math.floor(at / NOTES_PER_BAR)
  const place = at % NOTES_PER_BAR
  const chord = CHORDS[bar]
  const isFast = tension >= JOINS.fast
  const notes: Note[] = []

  const playChord = (part: Part, pattern: string, up: number) => {
    const mark = pattern[place]
    if (mark !== ".") notes.push({ part, pitch: chord[Number(mark)] + up })
  }
  const beat = (part: Part, pattern: string) => {
    if (pattern[place] === "x") notes.push({ part, pitch: 0 })
  }

  playChord("bass", PATTERNS.bass, -24)
  playChord("pluck", isFast ? PATTERNS.fastPluck : PATTERNS.pluck, 12)
  if (tension >= JOINS.drums) {
    beat("kick", PATTERNS.kick)
    beat("snare", PATTERNS.snare)
    beat("hat", isFast ? PATTERNS.fastHat : PATTERNS.hat)
  }
  const letter = LEAD[bar][place]
  if (tension >= JOINS.lead && letter !== ".") {
    notes.push({ part: "lead", pitch: letterPitch(letter) })
  }
  return notes
}
