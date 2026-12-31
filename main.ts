import "./style.css"
import type { Result } from "./src/draw/endCard"
import { createView, dangerOf } from "./src/draw/view"
import { createControls } from "./src/session/controls"
import { findEvents, type GameEvent } from "./src/session/events"
import { createOnlinePanel } from "./src/draw/onlinePanel"
import { createOnline } from "./src/net/online"
import { peerTransport } from "./src/net/peerTransport"
import { createRoomCode, linkToRoom, roomInLink } from "./src/net/rooms"
import { createGame, type Game } from "./src/session/game"
import type { OnlineGame } from "./src/session/rollback"
import { createKeyboard } from "./src/session/keyboard"
import { createLoop } from "./src/session/loop"
import { createRecord } from "./src/session/record"
import { createReplay, type Replay } from "./src/session/replay"
import { countScore, NO_SCORE } from "./src/session/score"
import { createMusic } from "./src/sound/music"
import { createSpeaker } from "./src/sound/speaker"
import { createSounds } from "./src/sound/sounds"
import type { Who } from "./src/sim/world"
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
const onRestart = () => {
  view.reset(game.current())
  result = null
  replay = null
  sinceResult = 0
}
const restart = () => {
  if (isPaused) setPaused(false)
  game.restart()
}
const startOver = () => {
  if (isPaused) setPaused(false)
  game.startOver()
}
/** The other player can't be made to wait. */
const togglePause = () => !onlineGame && !result && setPaused(!isPaused)
/** Start on a gamepad does what is wanted at the time. */
const onStart = () => (result ? restart() : togglePause())

const keyboard = createKeyboard({
  onRestart: restart,
  onStartOver: startOver,
  onMute: speaker.toggleMute,
  onPause: togglePause,
})
const controls = createControls(keyboard, onStart)
const localGame = createGame(level, controls.read, onEvent, onRestart)
let game: Game = localGame
let onlineGame: OnlineGame | null = null
const loop = createLoop({
  step: () => game.step(),
  speed: () => onlineGame?.speed() ?? 1,
})

/** They outlive a reload of this tab, so that it finds back to its game. */
const GUEST = "shape-happens-guest"
const ROOM = "shape-happens-room"
const guest = sessionStorage.getItem(GUEST) ?? createRoomCode()
sessionStorage.setItem(GUEST, guest)

const switchTo = (next: Game, online: OnlineGame | null) => {
  if (isPaused) setPaused(false)
  game = next
  onlineGame = online
  onRestart()
}
const online = createOnline({
  level,
  transport: peerTransport,
  build: __BUILD__,
  guest,
  readButtons: controls.readAll,
  onEvent,
  onRestart,
  onGame(next) {
    // They may come back to it after the connection was lost.
    if (!onlineGame) score = NO_SCORE
    switchTo(next, next)
  },
  onStatus(status) {
    panel.show(status)
    const { kind } = status
    const isOver = kind !== "playing" && kind !== "lost"
    if (isOver && onlineGame) {
      switchTo(localGame, null)
      localGame.startOver()
    }
  },
})
const host = (code: string, who: Who) => {
  sessionStorage.setItem(ROOM, `${code} ${who}`)
  online.host(code, who)
}
const panel = createOnlinePanel({
  onHost: (who) => host(createRoomCode(), who),
  onJoin(code) {
    history.replaceState(null, "", linkToRoom(location.href, code))
    online.join(code)
  },
  onLeave() {
    sessionStorage.removeItem(ROOM)
    history.replaceState(null, "", location.pathname)
    online.leave()
  },
})
const invited = roomInLink(location.href)
const [ownCode, ownWho] = sessionStorage.getItem(ROOM)?.split(" ") ?? []
if (invited) online.join(invited)
else if (ownCode) host(ownCode, ownWho === "jeff" ? "jeff" : "jacob")

/** Short waits come and go, and would only flicker. */
const SECONDS_TO_TELL = 0.7
let heldUp = 0
const tellHeldUp = (delta: number) => {
  if (!onlineGame) return
  const before = heldUp
  heldUp = onlineGame.isHeldUp() ? heldUp + delta : 0
  if (before < SECONDS_TO_TELL && heldUp >= SECONDS_TO_TELL) {
    panel.setHeldUp(true)
  }
  if (before >= SECONDS_TO_TELL && heldUp === 0) panel.setHeldUp(false)
}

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
  tellHeldUp(delta)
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
