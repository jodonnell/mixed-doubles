import type { GameEvent } from "@/src/session/events"
import type { Who } from "@/src/sim/world"
import type { Speaker } from "./speaker"

type Tone = Readonly<{
  /** In hertz, at the start and the end. */
  from: number
  to: number
  seconds: number
  shape?: OscillatorType
  volume?: number
  /** Seconds from now. */
  after?: number
}>

export type Sounds = Readonly<{
  /** A player is close to the void. */
  warn: () => void
  /** In the menu: on to another button, a press of it, and back. */
  menu: (move: "go" | "press" | "back") => void
  react: (event: GameEvent) => void
}>

/** Jacob sounds lower than Jeff, so that each is known by ear. */
const PITCH: Record<Who, number> = { jeff: 1.25, jacob: 0.9 }

/** Sounds that are made as they are needed, so there are no files to load. */
export const createSounds = ({ start, isStarted }: Speaker): Sounds => {
  /** Swells at once, and fades out. */
  const fade = (volume: number, at: number, seconds: number): GainNode => {
    const { context, output } = start()
    const gain = context.createGain()
    gain.gain.setValueAtTime(0.0001, at)
    gain.gain.exponentialRampToValueAtTime(volume, at + 0.008)
    gain.gain.exponentialRampToValueAtTime(0.0001, at + seconds)
    gain.connect(output)
    return gain
  }

  const tone = ({
    from,
    to,
    seconds,
    shape = "triangle",
    volume = 0.5,
    after = 0,
  }: Tone) => {
    const { context } = start()
    const at = context.currentTime + after
    const oscillator = context.createOscillator()
    oscillator.type = shape
    oscillator.frequency.setValueAtTime(from, at)
    oscillator.frequency.exponentialRampToValueAtTime(to, at + seconds)
    oscillator.connect(fade(volume, at, seconds))
    oscillator.start(at)
    oscillator.stop(at + seconds)
  }

  /** A puff or a crash: the higher the pitch, the brighter. */
  const hiss = (pitch: number, seconds: number, volume: number) => {
    const { context } = start()
    const length = Math.ceil(context.sampleRate * seconds)
    const buffer = context.createBuffer(1, length, context.sampleRate)
    const samples = buffer.getChannelData(0)
    for (let i = 0; i < length; i += 1) samples[i] = Math.random() * 2 - 1
    const source = context.createBufferSource()
    source.buffer = buffer
    const filter = context.createBiquadFilter()
    filter.type = "lowpass"
    filter.frequency.value = pitch
    source.connect(filter)
    filter.connect(fade(volume, context.currentTime, seconds))
    source.start()
  }

  const tune = (notes: readonly number[], gap: number, shape: OscillatorType) =>
    notes.forEach((note, i) => {
      const seconds = i === notes.length - 1 ? gap * 3 : gap * 1.1
      const after = i * gap
      tone({ from: note, to: note * 0.99, seconds, shape, volume: 0.3, after })
    })

  return {
    menu(move) {
      // A browser would complain of a sound before anything was pressed.
      if (move === "go" && !isStarted()) return
      if (move === "go") tune([440], 0.05, "triangle")
      if (move === "press") tune([523, 784], 0.06, "triangle")
      if (move === "back") tune([523, 392], 0.06, "triangle")
    },
    warn: () => tune([880, 660], 0.09, "square"),
    react(event) {
      switch (event.kind) {
        case "jump": {
          const pitch = PITCH[event.who]
          tone({ from: 260 * pitch, to: 560 * pitch, seconds: 0.13 })
          break
        }
        case "land":
          hiss(500, 0.08, 0.3)
          break
        case "transform":
          if (event.who === "jeff") {
            tone({
              from: 180,
              to: 420,
              seconds: 0.09,
              shape: "square",
              volume: 0.2,
            })
            hiss(1400, 0.1, 0.4)
          } else {
            tone({ from: 700, to: 520, seconds: 0.22, volume: 0.3 })
            tone({ from: 1050, to: 800, seconds: 0.18, volume: 0.2 })
          }
          break
        case "revert":
          tone({ from: 480, to: 240, seconds: 0.09, volume: 0.3 })
          break
        case "pull":
          tone({ from: 200, to: 950, seconds: 0.28, volume: 0.4 })
          break
        case "arrive":
          tone({ from: 700, to: 1100, seconds: 0.07, volume: 0.5 })
          break
        case "clutch":
          tune([784, 1047, 1319, 1568], 0.06, "square")
          break
        case "open":
          tune([392, 587], 0.07, "square")
          break
        case "shut":
          tone({
            from: 300,
            to: 130,
            seconds: 0.12,
            shape: "square",
            volume: 0.2,
          })
          break
        case "launch":
          tone({ from: 140, to: 900, seconds: 0.3, volume: 0.6 })
          tone({
            from: 420,
            to: 1300,
            seconds: 0.22,
            shape: "square",
            volume: 0.12,
          })
          break
        case "smash":
          // It comes for each tile, and they add up.
          tone({ from: 130, to: 40, seconds: 0.25, volume: 0.25 })
          hiss(1800, 0.3, 0.25)
          break
        case "rumble":
          tone({ from: 70, to: 95, seconds: 0.4, shape: "sawtooth" })
          hiss(240, 0.5, 0.45)
          break
        case "aim":
          // He clears his throat.
          tone({ from: 62, to: 118, seconds: 0.7, shape: "sawtooth" })
          tone({ from: 66, to: 90, seconds: 0.8, shape: "square", volume: 0.2 })
          if (event.by === "throw") tune([660, 880, 660, 880], 0.08, "square")
          break
        case "slam":
          tone({ from: 120, to: 28, seconds: 0.5, volume: 0.9 })
          hiss(700, 0.45, 0.6)
          break
        case "throw":
          tone({ from: 420, to: 140, seconds: 0.45, volume: 0.4 })
          hiss(1600, 0.35, 0.3)
          break
        case "ruin":
          tone({ from: 150, to: 25, seconds: 0.9, volume: 0.9 })
          hiss(1200, 1.1, 0.7)
          tone({
            from: 240,
            to: 120,
            seconds: 0.6,
            shape: "sawtooth",
            volume: 0.35,
            after: 0.25,
          })
          break
        case "plunge":
          tone({ from: 1100, to: 90, seconds: 1.9, volume: 0.35, after: 0.9 })
          tone({ from: 90, to: 22, seconds: 0.9, volume: 0.9, after: 2.7 })
          break
        case "shatter":
          tone({ from: 190, to: 60, seconds: 0.14, volume: 0.4 })
          hiss(900, 0.2, 0.4)
          break
        case "crumble":
          hiss(350, 0.22, 0.5)
          break
        case "checkpoint":
          tune([523, 784, 1047], 0.08, "triangle")
          break
        case "fire":
          tone({ from: 160, to: 45, seconds: 0.2, volume: 0.6 })
          hiss(800, 0.16, 0.35)
          break
        case "block":
          tone({ from: 1250, to: 1150, seconds: 0.3, volume: 0.35 })
          tone({ from: 1870, to: 1760, seconds: 0.22, volume: 0.2 })
          hiss(4000, 0.08, 0.4)
          break
        case "lose":
          // A trombone that is sorry for you
          tune([311, 294, 277, 262], 0.2, "sawtooth")
          break
        case "win":
          tune([523, 659, 784, 1047], 0.12, "triangle")
          break
      }
    },
  }
}
