import "./style.css"
import { createView } from "./src/draw/view"
import { countBlame, NO_BLAME } from "./src/session/blame"
import { createGame } from "./src/session/game"
import { createKeyboard } from "./src/session/keyboard"
import { createLoop } from "./src/session/loop"
import { createSounds } from "./src/sound/sounds"
import { FIRST_LEVEL, FIRST_SCROLL_SPEED } from "./src/sim/firstLevel"
import { parseLevel } from "./src/sim/level"

const level = parseLevel(FIRST_LEVEL, FIRST_SCROLL_SPEED)
const view = await createView(level)
const sounds = createSounds()
const keyboard = createKeyboard({
  onMute: sounds.toggleMute,
  onRestart() {
    game.restart()
    view.reset()
  },
})
let blame = NO_BLAME
const game = createGame(level, keyboard.read, (event) => {
  blame = countBlame(blame, event)
  view.react(event, game.current())
  sounds.react(event)
})
const loop = createLoop({ step: game.step })

view.onFrame(() => {
  loop.advance()
  view.draw(game.previous(), game.current(), loop.alpha(), blame)
})
loop.start()
document.documentElement.dataset.started = "true"
