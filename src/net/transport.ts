/** A link to another computer. What is sent arrives, in order, until it closes. */
export type Connection = Readonly<{
  send: (message: string) => void
  /** What arrives can be anything: whoever has the room's code can send it. */
  onMessage: (listener: (data: unknown) => void) => void
  /** Called once, whichever side closed it. */
  onClose: (listener: () => void) => void
  close: () => void
}>

/** Why there is no connection. */
export type Failure = "taken" | "nobody" | "blocked" | "offline"

export class TransportError extends Error {
  readonly failure: Failure

  constructor(failure: Failure, message: string = failure) {
    super(message)
    this.failure = failure
  }
}

/** How two computers find each other. Both fail with a `TransportError`. */
export type Transport = Readonly<{
  /** Takes in whoever connects to this id, until the returned function is called. */
  listen: (
    id: string,
    onConnection: (connection: Connection) => void,
  ) => Promise<() => void>
  connect: (id: string) => Promise<Connection>
}>
