export type Speaker = Readonly<{
  /** Browsers allow sound only once a key was pressed, so ask for it only then. */
  start: () => Readonly<{ context: AudioContext; output: AudioNode }>
  isStarted: () => boolean
  toggleMute: () => void
}>

const VOLUME = 0.35

/** What all sounds and the music come out of. */
export const createSpeaker = (): Speaker => {
  let isMuted = false
  let audio: { context: AudioContext; output: GainNode } | null = null
  return {
    start() {
      if (!audio) {
        const context = new AudioContext()
        const output = context.createGain()
        output.gain.value = isMuted ? 0 : VOLUME
        // It keeps many sounds at once from crackling.
        const limiter = context.createDynamicsCompressor()
        output.connect(limiter)
        limiter.connect(context.destination)
        audio = { context, output }
      }
      if (audio.context.state === "suspended") void audio.context.resume()
      return audio
    },
    isStarted: () => audio !== null,
    toggleMute() {
      isMuted = !isMuted
      audio?.output.gain.setTargetAtTime(
        isMuted ? 0 : VOLUME,
        audio.context.currentTime,
        0.02,
      )
    },
  }
}
