import type { GameEvent } from "@/src/session/events"
import type { Who } from "@/src/sim/world"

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
  react: (event: GameEvent) => void
  toggleMute: () => void
}>

const VOLUME = 0.35
/** Jacob sounds lower than Jeff, so that each is known by ear. */
const PITCH: Record<Who, number> = { jeff: 1.25, jacob: 0.9 }

/** Sounds that are made as they are needed, so there are no files to load. */
export const createSounds = (): Sounds => {
  let isMuted = false
  let audio: { context: AudioContext; output: GainNode } | null = null

  /** Browsers allow sound only once a key was pressed, so it isn't made before. */
  const start = () => {
    if (!audio) {
      const context = new AudioContext()
      const output = context.createGain()
      output.gain.value = isMuted ? 0 : VOLUME
      output.connect(context.destination)
      audio = { context, output }
    }
    if (audio.context.state === "suspended") void audio.context.resume()
    return audio
  }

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
    toggleMute() {
      isMuted = !isMuted
      if (audio) audio.output.gain.value = isMuted ? 0 : VOLUME
    },
  }
}
