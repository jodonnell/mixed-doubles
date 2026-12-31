import type { Buttons } from "@/src/sim/buttons"
import type { Level } from "@/src/sim/level"
import type { Who, World } from "@/src/sim/world"
import { findEvents, type GameEvent } from "./events"
import { HISTORY_STEPS, type Game } from "./game"
import { buttonsOf, commandOf, guessAfter, toInput, type Input } from "./input"
import { commandRun, isRestart, stepRun, type Command, type Run } from "./run"

/** Steps from a press to its effect. Too few to feel, and they save many guesses. */
const DELAY = 2
/** For how many steps it guesses what the other one does, before it waits for them. */
export const MAX_GUESSED = 15
/** Nobody can be further ahead than this who plays by the rules. */
const MAX_EARLY = 4 * MAX_GUESSED
/** Within how many steps the same event is one that was seen before it was corrected. */
const SAME_WITHIN = 12
/** These can't be taken back, so they wait until they are certain. */
const CERTAIN = new Set<GameEvent["kind"]>([
  "lose",
  "win",
  "clutch",
  "checkpoint",
])

export type OnlineGame = Game &
  Readonly<{
    /** Takes in what the other player did in their next step. False if it can't be. */
    receive: (input: Input, theirLead: number) => boolean
    /** How fast to go for the two to stay together. Whoever is ahead slows down. */
    speed: () => number
    /** Whether it is waiting for the other player. */
    isHeldUp: () => boolean
  }>

type RollbackOptions = Readonly<{
  levels: readonly Level[]
  /** Whom this computer's player plays. */
  who: Who
  /** It must be the same for both. */
  start: Run
  readButtons: () => Buttons
  /** Sends what was done in the next step, and how far this side is ahead. */
  send: (input: Input, lead: number) => void
  onEvent?: (event: GameEvent) => void
  onRestart?: () => void
  /** Called with each step once nothing can change it, and how many there were. */
  onCertain?: (run: Run, steps: number) => void
}>

const keyOf = (event: GameEvent): string =>
  // Where a shot is blocked changes as steps are corrected.
  event.kind === "block" ? event.kind : JSON.stringify(event)

/**
 * A game with the other player on another computer. Both run all of it, and send only
 * what they press. Until that arrives it is guessed, and if the guess was wrong, the
 * steps since are run again.
 */
export const createRollback = ({
  levels,
  who,
  start,
  readButtons,
  send,
  onEvent = () => {},
  onRestart = () => {},
  onCertain = () => {},
}: RollbackOptions): OnlineGame => {
  const mine: Input[] = Array.from({ length: DELAY }, () => 0)
  const theirs: Input[] = [...mine]
  /** What the other one was taken to do in each step. */
  const guessed: Input[] = []
  /** How many steps have been run, and how many of them are certain. */
  let steps = 0
  let certain = 0
  /** The runs from the last certain one up to the current one. */
  let runs: Run[] = [start]
  let previous: World = start.world
  let history: World[] = [start.world]
  let command: Command | null = null
  let isHeldUp = false
  let theirLead = 0
  let ahead = 0
  const seen = new Map<string, number>()

  const current = () => runs[runs.length - 1]
  const lead = () => steps - theirs.length

  const show = (key: string, step: number, tell: () => void) => {
    const last = seen.get(key)
    if (last !== undefined && Math.abs(step - last) <= SAME_WITHIN) return
    seen.set(key, step)
    tell()
  }

  const runStep = (step: number) => {
    const their =
      step < theirs.length
        ? theirs[step]
        : guessAfter(theirs[theirs.length - 1])
    guessed[step] = their
    const before = current()
    const asked = commandOf(mine[step]) ?? commandOf(their)
    const my = buttonsOf(mine[step])
    const other = buttonsOf(their)
    const buttons =
      who === "jeff" ? { jeff: my, jacob: other } : { jeff: other, jacob: my }
    const after = asked
      ? commandRun(levels, before, asked)
      : stepRun(levels, before, buttons)
    runs.push(after)
    previous = before.world
    if (isRestart(before, after)) {
      previous = after.world
      show("restart", step, onRestart)
      return
    }
    for (const event of findEvents(
      levels[before.level],
      before.world,
      after.world,
    )) {
      if (CERTAIN.has(event.kind)) continue
      show(keyOf(event), step, () => onEvent(event))
    }
  }

  const settle = () => {
    while (certain < Math.min(steps, theirs.length)) {
      const [before, after] = runs
      runs = runs.slice(1)
      certain += 1
      if (isRestart(before, after)) {
        history = [after.world]
      } else if (before !== after) {
        history.push(after.world)
        if (history.length > HISTORY_STEPS) history.shift()
        findEvents(levels[before.level], before.world, after.world)
          .filter(({ kind }) => CERTAIN.has(kind))
          .forEach(onEvent)
      }
      onCertain(after, certain)
    }
  }

  return {
    step() {
      isHeldUp = lead() >= MAX_GUESSED
      if (isHeldUp) return
      const input = toInput(readButtons(), command)
      command = null
      mine.push(input)
      send(input, lead())
      runStep(steps)
      steps += 1
      ahead += ((lead() - theirLead) / 2 - ahead) * 0.1
      settle()
    },
    receive(input, newLead) {
      if (theirs.length - steps > MAX_EARLY) return false
      const step = theirs.length
      theirs.push(input)
      theirLead = newLead
      if (step < steps && guessed[step] !== input) {
        runs = runs.slice(0, step - certain + 1)
        for (let again = step; again < steps; again += 1) runStep(again)
      }
      settle()
      return true
    },
    speed: () => 1 - Math.max(0, Math.min(5, ahead - 0.5)) * 0.03,
    isHeldUp: () => isHeldUp,
    level: () => current().level,
    command: (wanted) => (command = wanted),
    elapsed: () => current().elapsed,
    previous: () => (isHeldUp ? current().world : previous),
    current: () => current().world,
    history: () => history,
    isWaiting: () => current().isWaiting,
  }
}
