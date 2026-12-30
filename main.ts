import "./style.css"
import type { Result } from "./src/draw/endCard"
import { createView, dangerOf } from "./src/draw/view"
import { createControls } from "./src/session/controls"
import { findEvents, type GameEvent } from "./src/session/events"
import { createGame } from "./src/session/game"
import { createKeyboard } from "./src/session/keyboard"
import { createLoop } from "./src/session/loop"
import { createRecord } from "./src/session/record"
import { createReplay, type Replay } from "./src/session/replay"
import { countScore, NO_SCORE } from "./src/session/score"
import { createMusic } from "./src/sound/music"
import { createSpeaker } from "./src/sound/speaker"
import { createSounds } from "./src/sound/sounds"
import { FIRST_LEVEL } from "./src/sim/firstLevel"

/** For how long a loss is seen as it happened, before its replay. */
const SECONDS_TO_REPLAY = 1.8

const level = FIRST_LEVEL
const view = await createView(level)
const speaker = createSpeaker()
const sounds = createSounds(speaker)
const music = createMusic(speaker)
const record = createRecord(localStorage)

let score = NO_SCORE
let result: Result | null = null
let sinceResult = 0
let replay: Replay | null = null
let isPaused = false

const finish = () => {
  const { outcome } = game.current()
  const steps = game.elapsed()
  if (!outcome) return
  const isRecord = outcome.isWon && record.offer(steps)
  result = { outcome, steps, best: record.best(), isRecord, score }
}
const onEvent = (event: GameEvent) => {
  score = countScore(score, event)
  view.react(event, game.current())
  sounds.react(event)
  if (event.kind === "win" || event.kind === "lose") finish()
}
const setPaused = (paused: boolean) => {
  isPaused = paused
  if (paused) loop.stop()
  else loop.start()
}
/** After a win there is nothing to go on with but a new game. */
const restart = (isNew = result?.outcome.isWon ?? false) => {
  if (isNew) game.startOver()
  else game.restart()
  view.reset(game.current())
  result = null
  replay = null
  sinceResult = 0
  if (isPaused) setPaused(false)
}
/** Start on a gamepad does what is wanted at the time. */
const onStart = () => (result ? restart() : setPaused(!isPaused))

const keyboard = createKeyboard({
  onRestart: () => restart(),
  onStartOver: () => restart(true),
  onMute: speaker.toggleMute,
  onPause: () => !result && setPaused(!isPaused),
})
const controls = createControls(keyboard, onStart)
const game = createGame(level, controls.read, onEvent)
const loop = createLoop({ step: game.step })

/** Rises on the way to the finish, and as the void comes close. */
const tension = () => {
  const { camera, players } = game.current()
  if (game.isWaiting() || result) return 0
  const danger = Math.max(
    dangerOf(players.jeff, camera),
    dangerOf(players.jacob, camera),
  )
  const progress = level.finish ? camera / level.finish : 0
  return Math.min(1, 0.2 + progress * 0.4 + danger * 0.8)
}

const advanceReplay = (delta: number) => {
  if (!result || result.outcome.isWon) return
  sinceResult += delta
  if (sinceResult < SECONDS_TO_REPLAY) return
  replay ??= createReplay(game.history(), (previous, current) =>
    findEvents(level, previous, current).forEach((event) =>
      view.react(event, current),
    ),
  )
  replay.advance(delta)
}

view.onFrame((delta) => {
  controls.poll()
  loop.advance()
  advanceReplay(delta)
  music.play(tension(), delta)
  music.muffle(isPaused || (result !== null && !result.outcome.isWon))
  const shown = replay ?? { ...game, alpha: loop.alpha }
  view.draw({
    previous: shown.previous(),
    current: shown.current(),
    alpha: shown.alpha(),
    isWaiting: game.isWaiting(),
    isPaused,
    isReplay: replay !== null,
    result,
  })
})
loop.start()
document.documentElement.dataset.started = "true"
