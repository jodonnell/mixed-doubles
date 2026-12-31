import {
  TransportError,
  type Connection,
  type Transport,
} from "@/src/net/transport"

/** A network in memory. Everything takes `delay` milliseconds, by the test's clock. */
export const createFakeNetwork = (delay: number) => {
  const rooms = new Map<string, (connection: Connection) => void>()
  const links: { cut: () => void; kill: () => void }[] = []

  const createPair = (): [Connection, Connection] => {
    let isDead = false
    const ends = [0, 1].map(() => ({
      isOpen: true,
      messages: [] as ((data: unknown) => void)[],
      closers: [] as (() => void)[],
    }))
    const shut = (end: (typeof ends)[number]) => {
      if (!end.isOpen) return
      end.isOpen = false
      end.closers.forEach((each) => each())
    }
    links.push({
      cut: () => ends.forEach(shut),
      kill: () => (isDead = true),
    })
    const create = (i: number): Connection => {
      const [own, other] = [ends[i], ends[1 - i]]
      return {
        send(message) {
          if (!own.isOpen) return
          setTimeout(() => {
            if (!isDead && other.isOpen) {
              other.messages.forEach((each) => each(message))
            }
          }, delay)
        },
        onMessage: (listener) => own.messages.push(listener),
        onClose: (listener) => own.closers.push(listener),
        close() {
          shut(own)
          setTimeout(() => !isDead && shut(other), delay)
        },
      }
    }
    return [create(0), create(1)]
  }
  const later = () => new Promise((resolve) => setTimeout(resolve, delay))

  const transport: Transport = {
    async listen(id, onConnection) {
      await later()
      if (rooms.has(id)) throw new TransportError("taken")
      rooms.set(id, onConnection)
      return () => rooms.delete(id)
    },
    async connect(id) {
      await later()
      const onConnection = rooms.get(id)
      if (!onConnection) throw new TransportError("nobody")
      const [guest, host] = createPair()
      onConnection(host)
      return guest
    },
  }
  return {
    transport,
    /** Closes the newest link for both sides. */
    cut: () => links.at(-1)?.cut(),
    /** Nothing arrives on the newest link any more, and nobody is told. */
    kill: () => links.at(-1)?.kill(),
  }
}
