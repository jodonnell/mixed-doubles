import type { Status } from "@/src/net/online"
import { button, element, withKeys } from "./dom"
import { NAMES } from "./names"

export type Corner = Readonly<{
  show: (status: Status) => void
  /** Whether the game waits for the other player to be heard of. */
  setHeldUp: (isHeldUp: boolean) => void
}>

/** What is needed while playing: the way to the menu, and online who you are. */
export const createCorner = (onMenu: () => void): Corner => {
  const corner = element("div", "corner")
  document.body.appendChild(corner)
  const menu = button(withKeys("Menu [Esc]"), "", () => {
    // Else the next space would press it again.
    menu.blur()
    onMenu()
  })
  const wait = element("p", "wait")
  return {
    show(status) {
      const isLost = status.kind === "lost"
      corner.classList.toggle("held", isLost)
      wait.textContent = isLost
        ? "Connection lost. Getting it back…"
        : "Waiting for the other one…"
      if (status.kind === "playing" || status.kind === "lost") {
        const { who } = status
        const name = element("strong", who, `You are ${NAMES[who]}`)
        corner.replaceChildren(wait, name, menu)
      } else if (status.kind === "waiting") {
        const room = element("span", "", `Room ${status.code} is open`)
        corner.replaceChildren(room, menu)
      } else corner.replaceChildren(menu)
    },
    setHeldUp: (isHeldUp) => corner.classList.toggle("held", isHeldUp),
  }
}
