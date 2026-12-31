import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { createOnline, type Status } from "@/src/net/online"
import type { OnlineGame } from "@/src/session/rollback"
import { NO_BUTTONS } from "@/src/sim/buttons"
import { parseLevel } from "@/src/sim/level"
import { STEPS_PER_SECOND } from "@/src/sim/pace"
import { createFakeNetwork } from "./fakeTransport"

const CODE = "ABC234"
const level = parseLevel(
  [
    "................................................................",
    "A.G...K.........................................................",
    "################################################################",
  ],
  0,
)

/** A computer whose player runs to the right. */
const createComputer = (
  { transport }: ReturnType<typeof createFakeNetwork>,
  { guest = "guest", build = "1" } = {},
) => {
  const statuses: Status[] = []
  let game: OnlineGame | null = null
  let right = true
  const online = createOnline({
    levels: [level],
    transport,
    build,
    guest,
    readButtons: () => ({ ...NO_BUTTONS, right }),
    onGame: (next) => (game = next),
    onStatus: (status) => statuses.push(status),
  })
  setInterval(() => game?.step(), 1000 / STEPS_PER_SECOND)
  return {
    ...online,
    game: () => game as OnlineGame,
    status: () => statuses.at(-1),
    stand: () => (right = false),
  }
}
const seconds = (count: number) => vi.advanceTimersByTimeAsync(count * 1000)

describe("playing online", () => {
  beforeEach(() => void vi.useFakeTimers())
  afterEach(() => void vi.useRealTimers())

  const meet = async () => {
    const network = createFakeNetwork(40)
    const host = createComputer(network)
    const guest = createComputer(network)
    host.host(CODE, "jacob")
    await seconds(0.2)
    expect(host.status()).toEqual({ kind: "waiting", code: CODE })
    guest.join(CODE)
    await seconds(0.5)
    return { network, host, guest }
  }

  it("brings two players together, each with their own character", async () => {
    const { host, guest } = await meet()
    expect(host.status()).toEqual({ kind: "playing", who: "jacob" })
    expect(guest.status()).toEqual({ kind: "playing", who: "jeff" })
    await seconds(2)
    host.stand()
    guest.stand()
    await seconds(1)
    const { players } = host.game().current()
    expect(players.jeff.x).toBeGreaterThan(level.jeffStart.x)
    expect(guest.game().current().players).toEqual(players)
  })

  it.each(["cut", "kill"] as const)(
    "goes on from the checkpoint after the link was lost (%s)",
    async (how) => {
      const { network, host, guest } = await meet()
      await seconds(3)
      expect(host.game().current().checkpoint).toBe(0)
      const { step } = host.game().current()
      network[how]()
      await seconds(how === "cut" ? 1 : 9.5)
      expect(host.status()).toEqual({ kind: "lost", who: "jacob" })
      await seconds(3)
      expect(host.status()).toEqual({ kind: "playing", who: "jacob" })
      expect(guest.status()).toEqual({ kind: "playing", who: "jeff" })
      expect(host.game().current().checkpoint).toBe(0)
      expect(host.game().elapsed()).toBeGreaterThan(step)
      await seconds(1)
      expect(guest.game().isHeldUp()).toBe(false)
    },
  )

  it("has no room for a third", async () => {
    const { network, host } = await meet()
    const third = createComputer(network, { guest: "third" })
    third.join(CODE)
    await seconds(1)
    expect(third.status()).toEqual({ kind: "failed", why: "full" })
    expect(host.status()).toEqual({ kind: "playing", who: "jacob" })
  })

  it("refuses a guest with another build", async () => {
    const network = createFakeNetwork(40)
    const host = createComputer(network)
    const guest = createComputer(network, { build: "2" })
    host.host(CODE, "jeff")
    await seconds(0.2)
    guest.join(CODE)
    await seconds(1)
    expect(guest.status()).toEqual({ kind: "failed", why: "build" })
  })

  it("says so when nobody is there", async () => {
    const guest = createComputer(createFakeNetwork(40))
    guest.join(CODE)
    await seconds(1)
    expect(guest.status()).toEqual({ kind: "failed", why: "nobody" })
  })

  it("tells the other one when somebody leaves", async () => {
    const first = await meet()
    first.guest.leave()
    await seconds(1)
    expect(first.host.status()).toEqual({ kind: "waiting", code: CODE })
    const second = await meet()
    second.host.leave()
    await seconds(1)
    expect(second.guest.status()).toEqual({ kind: "left" })
  })
})
