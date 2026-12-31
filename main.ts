import "./style.css"
import type { Result } from "./src/draw/endCard"
import { createStage, createView, dangerOf } from "./src/draw/view"
import { createControls } from "./src/session/controls"
import { findEvents, type GameEvent } from "./src/session/events"
import { createCorner } from "./src/draw/corner"
import { createMenu } from "./src/draw/menu"
import { createOnline } from "./src/net/online"
import { peerTransport } from "./src/net/peerTransport"
import { createRoomCode, linkToRoom, roomInLink } from "./src/net/rooms"
import { createGame, type Game } from "./src/session/game"
import type { OnlineGame } from "./src/session/rollback"
import { createKeyboard } from "./src/session/keyboard"
import { createLoop } from "./src/session/loop"
import { createPadMoves } from "./src/session/menuKeys"
import { LEVEL_COMMANDS } from "./src/session/run"
import { createRecord } from "./src/session/record"
import { createReplay, type Replay } from "./src/session/replay"
import { countScore, NO_SCORE, starsOf } from "./src/session/score"
import { createMusic } from "./src/sound/music"
import { createSpeaker } from "./src/sound/speaker"
import { createSounds } from "./src/sound/sounds"
import { NO_BUTTONS } from "./src/sim/buttons"
import { LEVELS, WORLD } from "./src/sim/levels"
import type { Who } from "./src/sim/world"

/** For how long a loss is seen as it happened, before its replay. */
const SECONDS_TO_REPLAY = 1.8

const stage = await createStage()
const views = LEVELS.map((level) => createView(stage, level))
/** Those of the level that is played. */
const view = () => views[game.level()]
const level = () => LEVELS[game.level()]
const speaker = createSpeaker()
const sounds = createSounds(speaker)
const music = createMusic(speaker)
const records = LEVELS.map((_, i) => createRecord(localStorage, i))

let score = NO_SCORE
let result: Result | null = null
let sinceResult = 0
let replay: Replay | null = null
let isPaused = false

const finish = () => {
  const { outcome } = game.current()
  const steps = game.elapsed()
  if (!outcome) return
  const record = records[game.level()]
  const isLastLevel = game.level() === LEVELS.length - 1
  const isRecord = outcome.isWon && record.offer(steps, starsOf(score))
  result = { outcome, steps, best: record.best(), isRecord, isLastLevel, score }
}
const onEvent = (event: GameEvent) => {
  score = countScore(score, event)
  view().react(event, game.current())
  sounds.react(event)
  if (event.kind === "win" || event.kind === "lose") finish()
}
/** The menu holds the game up too, but not online. */
const isHeld = () => isPaused || (menu.isOpen() && !onlineGame)
const holdOrGoOn = () => {
  if (isHeld()) loop.stop()
  else loop.start()
}
const setPaused = (paused: boolean) => {
  isPaused = paused
  holdOrGoOn()
}
let shownLevel = 0
const onRestart = () => {
  // The other one may have chosen it.
  if (game.level() !== shownLevel) menu.close()
  shownLevel = game.level()
  views.forEach((each, i) => each.show(i === game.level()))
  if (game.elapsed() === 0) score = NO_SCORE
  view().reset(game.current())
  result = null
  replay = null
  sinceResult = 0
}
const restart = () => {
  if (isPaused) setPaused(false)
  game.command("restart")
}
const startOver = () => {
  if (isPaused) setPaused(false)
  game.command("startOver")
}
/** The other player can't be made to wait. */
const togglePause = () => !onlineGame && !result && setPaused(!isPaused)
/** Start on a gamepad does what is wanted at the time. */
const onStart = () => {
  if (menu.isOpen()) return
  if (result) restart()
  else togglePause()
}
const openMenu = () => {
  if (menu.isOpen()) return
  sounds.menu("press")
  menu.open()
}

const keyboard = createKeyboard({
  onRestart: restart,
  onStartOver: startOver,
  onMute: speaker.toggleMute,
  onPause: togglePause,
  onMenu: openMenu,
})
const controls = createControls(keyboard, onStart, openMenu)
const localGame = createGame(LEVELS, controls.read, onEvent, onRestart)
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
  levels: LEVELS,
  transport: peerTransport,
  build: __BUILD__,
  guest,
  // The view goes on while one of them looks at the menu.
  readButtons: () => (menu.isOpen() ? NO_BUTTONS : controls.readAll()),
  onEvent,
  onRestart,
  onGame(next) {
    // They may come back to it after the connection was lost.
    if (!onlineGame) score = NO_SCORE
    switchTo(next, next)
  },
  onStatus(status) {
    const { kind } = status
    const isOver = kind !== "playing" && kind !== "lost"
    if (isOver && onlineGame) {
      switchTo(localGame, null)
      localGame.command("startOver")
    }
    menu.show(status)
    holdOrGoOn()
    corner.show(status)
  },
})
const host = (code: string, who: Who) => {
  sessionStorage.setItem(ROOM, `${code} ${who}`)
  online.host(code, who)
}
const corner = createCorner(openMenu)
const menu = createMenu({
  levels: WORLD.map(({ name }) => name),
  records,
  isStarted: () => game.elapsed() > 0 || game.level() > 0,
  onHost: (who) => host(createRoomCode(), who),
  onJoin(code) {
    history.replaceState(null, "", linkToRoom(location.href, code))
    online.join(code)
  },
  onLevel(chosen) {
    game.command(LEVEL_COMMANDS[chosen])
  },
  onLeave() {
    sessionStorage.removeItem(ROOM)
    history.replaceState(null, "", location.pathname)
    online.leave()
  },
  onQuit: () => window.close(),
  onToggle(isOpen) {
    // Whoever comes back from the menu wants to play.
    if (!isOpen) isPaused = false
    controls.ignoreHeld()
    holdOrGoOn()
  },
  onMove: sounds.menu,
})
const invited = roomInLink(location.href)
const [ownCode, ownWho] = sessionStorage.getItem(ROOM)?.split(" ") ?? []
if (invited) online.join(invited)
else if (ownCode) host(ownCode, ownWho === "jeff" ? "jeff" : "jacob")
else {
  corner.show({ kind: "offline" })
  menu.open()
}

/** Short waits come and go, and would only flicker. */
const SECONDS_TO_TELL = 0.7
let heldUp = 0
const tellHeldUp = (delta: number) => {
  if (!onlineGame) return
  const before = heldUp
  heldUp = onlineGame.isHeldUp() ? heldUp + delta : 0
  if (before < SECONDS_TO_TELL && heldUp >= SECONDS_TO_TELL) {
    corner.setHeldUp(true)
  }
  if (before >= SECONDS_TO_TELL && heldUp === 0) corner.setHeldUp(false)
}

/** Rises on the way to the finish, and as the void comes close. */
const tension = () => {
  const { camera, players } = game.current()
  if (game.isWaiting() || result) return 0
  const danger = Math.max(
    dangerOf(players.jeff, camera),
    dangerOf(players.jacob, camera),
  )
  // Whoever has the Colossus behind them doesn't need to be told.
  const isChased = game.current().colossus?.fallenAt === null
  const least = isChased ? 0.7 : 0
  const progress = level().finish ? camera / (level().finish ?? 1) : 0
  return Math.min(1, Math.max(least, 0.2 + progress * 0.4 + danger * 0.8))
}

/** A beep now and then for as long as the void is close, sooner the closer it is. */
let sinceWarning = 0
const warn = (delta: number) => {
  sinceWarning += delta
  const { camera, players } = game.current()
  const danger = Math.max(
    dangerOf(players.jeff, camera),
    dangerOf(players.jacob, camera),
  )
  if (result || isHeld() || game.isWaiting() || danger < 0.15) return
  if (sinceWarning < 0.75 - danger * 0.4) return
  sinceWarning = 0
  sounds.warn()
}

const advanceReplay = (delta: number) => {
  if (!result || result.outcome.isWon) return
  sinceResult += delta
  if (sinceResult < SECONDS_TO_REPLAY) return
  replay ??= createReplay(game.history(), (previous, current) =>
    findEvents(level(), previous, current).forEach((event) =>
      view().react(event, current),
    ),
  )
  replay.advance(delta)
}

views.forEach((each, i) => each.show(i === game.level()))
/** Longer than a view takes to open, as a level starts. */
const SECONDS_TO_OPEN = 0.6
const padMoves = createPadMoves()
let sinceMenu = 0
stage.onFrame((delta) => {
  const wasInMenu = menu.isOpen()
  controls.poll()
  const moves = padMoves(navigator.getGamepads(), delta)
  if (wasInMenu) moves.forEach(menu.move)
  loop.advance()
  tellHeldUp(delta)
  warn(delta)
  music.play(tension(), delta)
  music.muffle(isPaused || (result !== null && !result.outcome.isWon))
  // Behind the menu it stands still, once the picture has opened.
  sinceMenu = menu.isOpen() && !onlineGame ? sinceMenu + delta : 0
  const isStill = sinceMenu > SECONDS_TO_OPEN
  stage.setStill(isStill)
  if (isStill) return
  advanceReplay(delta)
  const shown = replay ?? { ...game, alpha: loop.alpha }
  view().draw({
    previous: shown.previous(),
    current: shown.current(),
    alpha: shown.alpha(),
    isWaiting: game.isWaiting() && !menu.isOpen(),
    isPaused: isPaused && !menu.isOpen(),
    isReplay: replay !== null,
    result,
  })
})
view().reset(game.current())
holdOrGoOn()
document.documentElement.dataset.started = "true"
