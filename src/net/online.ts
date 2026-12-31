import type { GameEvent } from "@/src/session/events"
import { createRollback, type OnlineGame } from "@/src/session/rollback"
import { startRun, type Run } from "@/src/session/run"
import type { Buttons } from "@/src/sim/buttons"
import type { Level } from "@/src/sim/level"
import { STEPS_PER_SECOND } from "@/src/sim/pace"
import type { Who } from "@/src/sim/world"
import { decode, encode, type Message, type Refusal } from "./messages"
import {
  TransportError,
  type Connection,
  type Failure,
  type Transport,
} from "./transport"

const PING_MS = 1000
/** A link that broke may never say so. */
const SILENT_MS = 8000
const RETRY_MS = 1500
/** For how long a guest who was playing tries to get back. */
const RETURN_MS = 60_000
/** A page that was reloaded may find its own room still open for a while. */
const TAKEN_TRIES = 6
const STEPS_PER_SUM = 2 * STEPS_PER_SECOND

export type Status =
  | Readonly<{ kind: "offline" | "opening" | "joining" }>
  /** The room is open, and nobody has come yet. */
  | Readonly<{ kind: "waiting"; code: string }>
  | Readonly<{ kind: "playing" | "lost"; who: Who }>
  /** The other one left on purpose. */
  | Readonly<{ kind: "left" }>
  | Readonly<{ kind: "failed"; why: Failure | Refusal }>

type OnlineOptions = Readonly<{
  levels: readonly Level[]
  transport: Transport
  /** Both need the same one, as others may have other rules. */
  build: string
  /** Tells this guest from others. It stays the same after a reload. */
  guest: string
  readButtons: () => Buttons
  onEvent?: (event: GameEvent) => void
  onRestart?: () => void
  /** A game with the other player starts, or goes on from a checkpoint. */
  onGame: (game: OnlineGame) => void
  onStatus: (status: Status) => void
}>

export type Online = Readonly<{
  /** Opens a room, and plays as one of the two. */
  host: (code: string, who: Who) => void
  join: (code: string) => void
  leave: () => void
}>

const otherOf = (who: Who): Who => (who === "jeff" ? "jacob" : "jeff")

const sumOf = (run: Run): number => {
  let sum = 0
  for (const letter of JSON.stringify(run)) {
    sum = (Math.imul(sum, 31) + letter.charCodeAt(0)) >>> 0
  }
  return sum
}

/** Closes a connection that has gone silent, and keeps this side from seeming so. */
const watch = (connection: Connection) => {
  let heard = Date.now()
  const timer = setInterval(() => {
    if (Date.now() - heard > SILENT_MS) connection.close()
    else connection.send(encode({ kind: "ping" }))
  }, PING_MS)
  connection.onMessage(() => (heard = Date.now()))
  connection.onClose(() => clearInterval(timer))
}

export const createOnline = (options: OnlineOptions): Online => {
  const { levels, transport, build, guest, onStatus } = options
  /** Ends what is going on, and tells what comes late that it is over. */
  let end = () => {}

  const begin = () => {
    end()
    const session = { isOver: false, closers: [] as (() => void)[] }
    end = () => {
      if (session.isOver) return
      session.isOver = true
      session.closers.forEach((close) => close())
    }
    return session
  }

  /** Plays over a connection. Returns what takes in the messages of the game. */
  const playOver = (connection: Connection, who: Who, start: Run) => {
    let latest = start
    const sums = {
      mine: new Map<number, number>(),
      theirs: new Map<number, number>(),
    }
    const compare = (steps: number) => {
      const mine = sums.mine.get(steps)
      const theirs = sums.theirs.get(steps)
      if (mine === undefined || theirs === undefined) return
      sums.mine.delete(steps)
      sums.theirs.delete(steps)
      // They come together again at the last checkpoint.
      if (mine !== theirs) connection.close()
    }
    const game = createRollback({
      ...options,
      who,
      start,
      send: (input, lead) =>
        connection.send(encode({ kind: "input", input, lead })),
      onCertain(run, steps) {
        latest = run
        if (steps % STEPS_PER_SUM !== 0) return
        const sum = sumOf(run)
        sums.mine.set(steps, sum)
        connection.send(encode({ kind: "sum", steps, sum }))
        compare(steps)
      },
    })
    options.onGame(game)
    onStatus({ kind: "playing", who })
    return {
      latest: () => latest,
      take(message: Message) {
        if (message.kind === "input") {
          if (!game.receive(message.input, message.lead)) connection.close()
        }
        if (message.kind === "sum" && sums.theirs.size < 10) {
          sums.theirs.set(message.steps, message.sum)
          compare(message.steps)
        }
      },
    }
  }

  return {
    host(code, who) {
      const session = begin()
      /** The guest who plays, and from where they go on if they come back. */
      let playing: { guest: string; connection: Connection } | null = null
      let match: ReturnType<typeof playOver> | null = null

      const onConnection = (connection: Connection) => {
        if (session.isOver) {
          connection.close()
          return
        }
        const refuse = (why: Refusal) => {
          connection.send(encode({ kind: "refused", why }))
          connection.close()
        }
        watch(connection)
        connection.onMessage((data) => {
          const message = decode(data)
          if (!message || session.isOver) return
          if (playing?.connection === connection) {
            if (message.kind === "leave") {
              playing = null
              match = null
              connection.close()
              onStatus({ kind: "waiting", code })
            } else match?.take(message)
            return
          }
          if (message.kind !== "hello") return
          if (message.build !== build) {
            refuse("build")
            return
          }
          if (playing && playing.guest !== message.guest) {
            refuse("full")
            return
          }
          const old = playing?.connection
          playing = { guest: message.guest, connection }
          old?.close()
          const last = match?.latest()
          const level = last?.level ?? 0
          const checkpoint = last?.world.checkpoint ?? null
          const elapsed = last?.elapsed ?? 0
          connection.send(
            encode({
              kind: "welcome",
              who: otherOf(who),
              level,
              checkpoint,
              elapsed,
            }),
          )
          match = playOver(
            connection,
            who,
            startRun(levels, level, checkpoint, elapsed),
          )
        })
        connection.onClose(() => {
          if (session.isOver || playing?.connection !== connection) return
          onStatus({ kind: "lost", who })
        })
      }

      session.closers.push(() => {
        playing?.connection.send(encode({ kind: "leave" }))
        playing?.connection.close()
      })
      const open = async (tries: number): Promise<void> => {
        try {
          const close = await transport.listen(code, onConnection)
          if (session.isOver) close()
          else {
            session.closers.push(close)
            onStatus({ kind: "waiting", code })
          }
        } catch (error) {
          if (session.isOver) return
          const why =
            error instanceof TransportError ? error.failure : "offline"
          if (why === "taken" && tries > 1) {
            setTimeout(() => !session.isOver && open(tries - 1), RETRY_MS)
          } else onStatus({ kind: "failed", why })
        }
      }
      onStatus({ kind: "opening" })
      void open(TAKEN_TRIES)
    },

    join(code) {
      const session = begin()
      /** Whom they played before the connection was lost, and until when to try. */
      let who: Who | null = null
      let until = 0

      const stop = (status: Status) => {
        end()
        onStatus(status)
      }
      const onLost = (why: Failure) => {
        if (session.isOver) return
        if (!who || Date.now() > until) {
          stop({ kind: "failed", why })
          return
        }
        onStatus({ kind: "lost", who })
        setTimeout(() => !session.isOver && reach(), RETRY_MS)
      }
      const reach = async (): Promise<void> => {
        let connection: Connection
        try {
          connection = await transport.connect(code)
        } catch (error) {
          onLost(error instanceof TransportError ? error.failure : "offline")
          return
        }
        if (session.isOver) {
          connection.close()
          return
        }
        const bye = () => {
          connection.send(encode({ kind: "leave" }))
          connection.close()
        }
        session.closers = [bye]
        let match: ReturnType<typeof playOver> | null = null
        watch(connection)
        connection.onMessage((data) => {
          const message = decode(data)
          if (!message || session.isOver) return
          if (message.kind === "refused") {
            stop({ kind: "failed", why: message.why })
          } else if (message.kind === "leave") {
            stop({ kind: "left" })
          } else if (message.kind === "welcome" && !match) {
            const { level, checkpoint, elapsed } = message
            const { checkpoints } = levels[level] ?? {}
            if (!checkpoints) return
            if (checkpoint !== null && !checkpoints[checkpoint]) return
            who = message.who
            const start = startRun(levels, level, checkpoint, elapsed)
            match = playOver(connection, who, start)
          } else match?.take(message)
        })
        connection.onClose(() => {
          if (match) until = Date.now() + RETURN_MS
          onLost("offline")
        })
        connection.send(encode({ kind: "hello", build, guest }))
      }
      onStatus({ kind: "joining" })
      void reach()
    },

    leave() {
      end()
      onStatus({ kind: "offline" })
    },
  }
}
