import type { Status } from "@/src/net/online"
import { linkToRoom, parseRoomCode } from "@/src/net/rooms"
import type { Who } from "@/src/sim/world"

const NAMES: Record<Who, string> = { jeff: "Jeff", jacob: "Jacob" }
const FAILURES = {
  taken: "That room is still open somewhere else. Try again.",
  nobody: "Nobody is in that room. Is the other page still open?",
  blocked: "Your networks won't connect directly. Try a phone hotspot.",
  offline: "The connection failed. Check the internet, and try again.",
  build: "One of you has an older version. Both reload the page.",
  full: "That room is full.",
}

type PanelOptions = Readonly<{
  /** How many there are. */
  levels: number
  onHost: (who: Who) => void
  onJoin: (code: string) => void
  onLeave: () => void
  /** By its place, from 0. Online it is for both. */
  onLevel: (level: number) => void
}>

export type OnlinePanel = Readonly<{
  show: (status: Status) => void
  /** Whether the game waits for the other player to be heard of. */
  setHeldUp: (isHeldUp: boolean) => void
}>

const element = <K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className: string,
  text = "",
): HTMLElementTagNameMap[K] => {
  const made = document.createElement(tag)
  made.className = className
  made.textContent = text
  return made
}

const button = (text: string, className: string, onClick: () => void) => {
  const made = element("button", className, text)
  made.addEventListener("click", () => {
    // Else the next space or enter would press it again.
    made.blur()
    onClick()
  })
  return made
}

/** The room, in the corner over the game. */
export const createOnlinePanel = ({
  levels: count,
  onHost,
  onJoin,
  onLeave,
  onLevel,
}: PanelOptions): OnlinePanel => {
  const panel = element("div", "online")
  document.body.appendChild(panel)
  const text = (words: string, className = "") => element("p", className, words)
  const leave = (words = "Leave") => button(words, "quiet", onLeave)

  const levels = () => {
    const row = element("div", "row levels")
    row.append(
      element("span", "", "Level"),
      ...Array.from({ length: count }, (_, i) =>
        button(String(i + 1), "", () => onLevel(i)),
      ),
    )
    return row
  }
  const showClosed = () =>
    panel.replaceChildren(levels(), button("Play online", "main", showChoice))

  const showChoice = () => {
    const form = element("form", "row")
    const code = element("input", "")
    code.placeholder = "Room code"
    code.ariaLabel = "Room code"
    code.maxLength = 12
    const problem = text("", "problem")
    form.append(code, element("button", "", "Join"))
    form.addEventListener("submit", (event) => {
      event.preventDefault()
      const parsed = parseRoomCode(code.value)
      if (parsed) onJoin(parsed)
      else problem.textContent = "A code has 6 letters and digits."
    })
    const row = element("div", "row")
    row.append(
      button("I'm Jeff", "jeff", () => onHost("jeff")),
      button("I'm Jacob", "jacob", () => onHost("jacob")),
    )
    panel.replaceChildren(
      text("Open a room. Who are you?"),
      row,
      text("Or join one:"),
      form,
      problem,
      button("Close", "quiet", showClosed),
    )
  }

  const showInvite = (code: string) => {
    const link = linkToRoom(location.href, code)
    // The desktop game has no address that others could open.
    const isWeb = location.protocol.startsWith("http")
    const copy = button(isWeb ? "Copy link" : "Copy code", "main", () => {
      navigator.clipboard.writeText(isWeb ? link : code).then(
        () => (copy.textContent = "Copied!"),
        () => (copy.textContent = "Copy it by hand:"),
      )
    })
    const row = element("div", "row")
    row.append(copy, element("strong", "code", code))
    panel.replaceChildren(
      text("Send this to the other player:"),
      row,
      ...(isWeb ? [text(link, "link")] : []),
      text("Waiting for them…"),
      leave("Close the room"),
    )
  }

  const showPlaying = (who: Who, words: string) => {
    const name = element("strong", `name ${who}`, `You are ${NAMES[who]}`)
    const row = element("div", "row")
    row.append(name, leave())
    panel.replaceChildren(row, levels(), text(words, "wait"))
  }

  showClosed()
  return {
    show(status) {
      switch (status.kind) {
        case "offline":
          showClosed()
          break
        case "opening":
          panel.replaceChildren(text("Opening a room…"), leave("Cancel"))
          break
        case "joining":
          panel.replaceChildren(text("Joining…"), leave("Cancel"))
          break
        case "waiting":
          showInvite(status.code)
          break
        case "playing":
          showPlaying(status.who, "Waiting for the other one…")
          break
        case "lost":
          showPlaying(status.who, "Connection lost. Getting it back…")
          panel.classList.add("held")
          return
        case "left":
          panel.replaceChildren(text("The other one left."), leave("Close"))
          break
        case "failed":
          panel.replaceChildren(text(FAILURES[status.why]), leave("Close"))
          break
      }
      panel.classList.remove("held")
    },
    setHeldUp: (isHeldUp) => panel.classList.toggle("held", isHeldUp),
  }
}
