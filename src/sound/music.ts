import type { Speaker } from "./speaker"
import { notesAt } from "./tune"

const BEATS_PER_MINUTE = 132
const NOTE_SECONDS = 60 / BEATS_PER_MINUTE / 4
/** Notes are handed over this long before they sound, so that a slow frame isn't heard. */
const AHEAD_SECONDS = 0.15
const A = 220

export type Music = Readonly<{
  /** Call it in every frame. `tension` goes from 0 to 1, and moves slowly. */
  play: (tension: number, delta: number) => void
  /** Muffles it, as from another room: while paused, and after a loss. */
  muffle: (isMuffled: boolean) => void
}>

export const createMusic = (speaker: Speaker): Music => {
  let graph: { filter: BiquadFilterNode; noise: AudioBuffer } | null = null
  let index = 0
  let nextAt = 0
  let tension = 0
  let isMuffled = false

  const setUp = () => {
    const { context, output } = speaker.start()
    if (graph) return { context, ...graph }
    const filter = context.createBiquadFilter()
    filter.type = "lowpass"
    filter.frequency.value = 9000
    const volume = context.createGain()
    volume.gain.value = 0.42
    filter.connect(volume)
    volume.connect(output)
    const noise = context.createBuffer(
      1,
      context.sampleRate / 4,
      context.sampleRate,
    )
    const samples = noise.getChannelData(0)
    for (let i = 0; i < samples.length; i += 1)
      samples[i] = Math.random() * 2 - 1
    graph = { filter, noise }
    return { context, filter, noise }
  }

  const fade = (volume: number, at: number, seconds: number) => {
    const { context, filter } = setUp()
    const gain = context.createGain()
    gain.gain.setValueAtTime(0.0001, at)
    gain.gain.exponentialRampToValueAtTime(volume, at + 0.006)
    gain.gain.exponentialRampToValueAtTime(0.0001, at + seconds)
    gain.connect(filter)
    return gain
  }

  const tone = (
    shape: OscillatorType,
    from: number,
    to: number,
    at: number,
    seconds: number,
    volume: number,
  ) => {
    const { context } = setUp()
    const oscillator = context.createOscillator()
    oscillator.type = shape
    oscillator.frequency.setValueAtTime(from, at)
    oscillator.frequency.exponentialRampToValueAtTime(to, at + seconds)
    oscillator.connect(fade(volume, at, seconds))
    oscillator.start(at)
    oscillator.stop(at + seconds)
  }

  const hiss = (above: number, at: number, seconds: number, volume: number) => {
    const { context, noise } = setUp()
    const source = context.createBufferSource()
    source.buffer = noise
    const filter = context.createBiquadFilter()
    filter.type = "highpass"
    filter.frequency.value = above
    source.connect(filter)
    filter.connect(fade(volume, at, seconds))
    source.start(at)
    source.stop(at + seconds)
  }

  const sound = (part: string, pitch: number, at: number) => {
    const hertz = A * 2 ** (pitch / 12)
    switch (part) {
      case "bass":
        tone("triangle", hertz, hertz, at, 0.2, 0.75)
        tone("square", hertz, hertz, at, 0.12, 0.08)
        break
      case "pluck":
        tone("triangle", hertz, hertz, at, 0.16, 0.2)
        break
      case "lead":
        tone("square", hertz * 2, hertz * 2, at, 0.26, 0.09)
        tone("triangle", hertz * 2, hertz * 2.01, at, 0.3, 0.16)
        break
      case "kick":
        tone("sine", 150, 42, at, 0.16, 0.9)
        break
      case "snare":
        hiss(1500, at, 0.12, 0.3)
        tone("triangle", 220, 130, at, 0.08, 0.3)
        break
      case "hat":
        hiss(7000, at, 0.04, 0.12)
        break
    }
  }

  return {
    play(wanted, delta) {
      if (!speaker.isStarted()) return
      const { context } = setUp()
      // Up at once, and down slowly
      const speed = wanted > tension ? 3 : 0.25
      tension += (wanted - tension) * Math.min(1, delta * speed)
      const now = context.currentTime
      // It goes on from here after a time in which nothing was drawn.
      if (nextAt < now) nextAt = now + 0.03
      while (nextAt < now + AHEAD_SECONDS) {
        for (const { part, pitch } of notesAt(index, tension)) {
          sound(part, pitch, nextAt)
        }
        index += 1
        nextAt += NOTE_SECONDS
      }
    },
    muffle(muffled) {
      if (muffled === isMuffled || !speaker.isStarted()) return
      isMuffled = muffled
      const { context, filter } = setUp()
      filter.frequency.setTargetAtTime(
        muffled ? 420 : 9000,
        context.currentTime,
        0.12,
      )
    },
  }
}
