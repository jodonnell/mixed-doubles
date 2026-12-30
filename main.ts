import "./style.css"
import { createView } from "./src/draw/view"
import { createGame } from "./src/session/game"
import { createKeyboard } from "./src/session/keyboard"
import { createLoop } from "./src/session/loop"
import { FIRST_LEVEL, FIRST_SCROLL_SPEED } from "./src/sim/firstLevel"
import { parseLevel } from "./src/sim/level"

const level = parseLevel(FIRST_LEVEL, FIRST_SCROLL_SPEED)
const view = await createView(level)
const keyboard = createKeyboard({
  onRestart() {
    game.restart()
    view.reset()
  },
})
const game = createGame(level, keyboard.read, (event) =>
  view.react(event, game.current()),
)
const loop = createLoop({ step: game.step })

view.onFrame(() => {
  loop.advance()
  view.draw(game.previous(), game.current(), loop.alpha())
})
loop.start()
document.documentElement.dataset.started = "true"
