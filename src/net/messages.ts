import { MAX_INPUT, type Input } from "@/src/session/input"
import type { Who } from "@/src/sim/world"

/** Why a guest can't come in. */
export type Refusal = "build" | "full"

export type Message =
  /** The guest's first one. `guest` stays the same when they come back. */
  | Readonly<{ kind: "hello"; build: string; guest: string }>
  /** The host's answer: whom the guest plays, and from where. */
  | Readonly<{
      kind: "welcome"
      who: Who
      level: number
      checkpoint: number | null
      elapsed: number
    }>
  | Readonly<{ kind: "refused"; why: Refusal }>
  | Readonly<{ kind: "input"; input: Input; lead: number }>
  /** What the game comes to after so many steps, to see that it is the same. */
  | Readonly<{ kind: "sum"; steps: number; sum: number }>
  | Readonly<{ kind: "ping" }>
  /** Goodbye, as opposed to a lost connection. */
  | Readonly<{ kind: "leave" }>

const MAX_LENGTH = 500

export const encode = (message: Message): string => JSON.stringify(message)

const isCount = (value: unknown): value is number =>
  Number.isSafeInteger(value) && (value as number) >= 0
const isText = (value: unknown): value is string => typeof value === "string"

/** It is missing if it isn't one of ours. */
export const decode = (data: unknown): Message | null => {
  if (!isText(data) || data.length > MAX_LENGTH) return null
  let value: Record<string, unknown> | null
  try {
    value = JSON.parse(data)
  } catch {
    return null
  }
  switch (value?.kind) {
    case "hello": {
      const { kind, build, guest } = value
      return isText(build) && isText(guest) ? { kind, build, guest } : null
    }
    case "welcome": {
      const { kind, who, level, checkpoint, elapsed } = value
      const isWho = who === "jeff" || who === "jacob"
      const isPlace = checkpoint === null || isCount(checkpoint)
      return isWho && isCount(level) && isPlace && isCount(elapsed)
        ? { kind, who, level, checkpoint, elapsed }
        : null
    }
    case "refused": {
      const { kind, why } = value
      return why === "build" || why === "full" ? { kind, why } : null
    }
    case "input": {
      const { kind, input, lead } = value
      return isCount(input) && input <= MAX_INPUT && Number.isSafeInteger(lead)
        ? { kind, input, lead: lead as number }
        : null
    }
    case "sum": {
      const { kind, steps, sum } = value
      return isCount(steps) && isCount(sum) ? { kind, steps, sum } : null
    }
    case "ping":
    case "leave":
      return { kind: value.kind }
    default:
      return null
  }
}
