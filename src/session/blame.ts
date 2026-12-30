import type { Both } from "@/src/sim/world"
import type { GameEvent } from "./events"

/** How often each player lost the game for both. */
export type Blame = Both<number>

export const NO_BLAME: Blame = { jeff: 0, jacob: 0 }

export const countBlame = (blame: Blame, event: GameEvent): Blame =>
  event.kind === "lose"
    ? { ...blame, [event.who]: blame[event.who] + 1 }
    : blame
