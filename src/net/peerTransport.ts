import type { DataConnection, Peer } from "peerjs"
import {
  TransportError,
  type Connection,
  type Failure,
  type Transport,
} from "./transport"

/** All games that use the public server share its ids. */
const PREFIX = "shape-happens-"
/** They tell each computer its own address. The game doesn't go through them. */
const ICE_SERVERS = [
  { urls: "stun:stun.l.google.com:19302" },
  { urls: "stun:stun.cloudflare.com:3478" },
]
const CONNECT_MS = 15_000
const RECONNECT_MS = 2000
/** For the last message to get out before the connection closes. */
const CLOSE_MS = 250

const FAILURES: Partial<Record<string, Failure>> = {
  "unavailable-id": "taken",
  "peer-unavailable": "nobody",
  "negotiation-failed": "blocked",
  "browser-incompatible": "blocked",
}
const toError = (error: Error & { type?: string }) =>
  new TransportError(FAILURES[error.type ?? ""] ?? "offline", error.message)

/** Signs on at the server that introduces the two computers to each other. */
const openPeer = async (id?: string): Promise<Peer> => {
  // Loaded only now, as many games are played on one computer.
  const { Peer } = await import("peerjs").catch(() => {
    throw new TransportError("offline")
  })
  const options = { debug: 0, config: { iceServers: ICE_SERVERS } }
  const peer = id ? new Peer(PREFIX + id, options) : new Peer(options)
  return new Promise((resolve, reject) => {
    const timer = setTimeout(
      () => fail(new TransportError("offline")),
      CONNECT_MS,
    )
    const fail = (error: TransportError) => {
      clearTimeout(timer)
      peer.destroy()
      reject(error)
    }
    const onError = (error: Error) => fail(toError(error))
    peer.once("error", onError)
    peer.once("open", () => {
      clearTimeout(timer)
      peer.off("error", onError)
      resolve(peer)
    })
  })
}

const wrap = (channel: DataConnection, onClosed = () => {}): Connection => {
  const listeners: ((data: unknown) => void)[] = []
  const closers: (() => void)[] = [onClosed]
  let isOpen = true
  const finish = () => {
    if (!isOpen) return
    isOpen = false
    closers.forEach((each) => each())
  }
  channel.on("data", (data) => {
    if (isOpen) listeners.forEach((each) => each(data))
  })
  channel.on("close", finish)
  channel.on("error", finish)
  return {
    send(message) {
      if (isOpen) channel.send(message)
    },
    onMessage: (listener) => listeners.push(listener),
    onClose: (listener) => closers.push(listener),
    close() {
      setTimeout(() => channel.close(), CLOSE_MS)
      finish()
    },
  }
}

/** Two browsers directly, over WebRTC. */
export const peerTransport: Transport = {
  async listen(id, onConnection) {
    const peer = await openPeer(id)
    let isClosed = false
    peer.on("connection", (channel) => {
      // The other formats are put together in memory, however large they are.
      if (channel.serialization !== "raw") {
        channel.close()
        return
      }
      channel.on("error", () => {})
      channel.once("open", () => onConnection(wrap(channel)))
    })
    peer.on("error", () => {})
    // Those who are connected stay so, but nobody else would find it.
    peer.on("disconnected", () => {
      setTimeout(() => {
        if (!isClosed && !peer.destroyed && peer.disconnected) peer.reconnect()
      }, RECONNECT_MS)
    })
    return () => {
      isClosed = true
      setTimeout(() => peer.destroy(), CLOSE_MS)
    }
  },

  async connect(id) {
    const peer = await openPeer()
    return new Promise((resolve, reject) => {
      const fail = (error: TransportError) => {
        clearTimeout(timer)
        peer.destroy()
        reject(error)
      }
      const timer = setTimeout(
        () => fail(new TransportError("blocked")),
        CONNECT_MS,
      )
      const channel = peer.connect(PREFIX + id, {
        reliable: true,
        serialization: "raw",
      })
      let isOpen = false
      const onError = (error: Error) => {
        if (!isOpen) fail(toError(error))
      }
      peer.on("error", onError)
      channel?.on("error", onError)
      channel?.once("open", () => {
        isOpen = true
        clearTimeout(timer)
        resolve(
          wrap(channel, () => setTimeout(() => peer.destroy(), 2 * CLOSE_MS)),
        )
      })
    })
  },
}
