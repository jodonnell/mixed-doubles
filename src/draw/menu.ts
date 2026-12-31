import type { Status } from "@/src/net/online"
import { moveOfKey, type Move } from "@/src/session/menuKeys"
import type { Record as BestOf } from "@/src/session/record"
import type { Who } from "@/src/sim/world"
import { button, element, withKeys } from "./dom"
import { nextInWay } from "./focus"
import {
  helpScreen,
  levelScreen,
  onlineScreen,
  quitScreen,
  roomScreen,
} from "./menuScreens"
import { createTitle } from "./menuTitle"

type MenuOptions = Readonly<{
  /** The names of the levels, in their order. */
  levels: readonly string[]
  records: readonly BestOf[]
  /** Whether there is a game to go back to. */
  isStarted: () => boolean
  /** By its place, from 0. Online it is for both. */
  onLevel: (level: number) => void
  onHost: (who: Who) => void
  onJoin: (code: string) => void
  onLeave: () => void
  /** Closes the window, if the browser allows it. */
  onQuit: () => void
  onToggle: (isOpen: boolean) => void
  onMove: (move: "go" | "press" | "back") => void
}>

export type Menu = Readonly<{
  isOpen: () => boolean
  open: () => void
  close: () => void
  /** What a gamepad does in it. The keyboard and the mouse it reads by itself. */
  move: (move: Move) => void
  show: (status: Status) => void
}>

type Screen = "main" | "levels" | "online" | "room" | "help" | "quit"

/** An online game says goodbye first, which takes a moment. */
const QUIT_MS = 400
/** Whoever still sees the page after this has a browser that kept it open. */
const REFUSED_MS = 1000

/** Over the game: how to play, with whom, and which level. */
export const createMenu = ({
  levels,
  records,
  isStarted,
  onLevel,
  onHost,
  onJoin,
  onLeave,
  onQuit,
  onToggle,
  onMove,
}: MenuOptions): Menu => {
  const menu = element("div", "menu")
  menu.role = "dialog"
  menu.ariaLabel = "Menu"
  menu.hidden = true
  document.body.appendChild(menu)
  let screen: Screen = "main"
  let status: Status = { kind: "offline" }
  /** Which button of the main screen leads to the present one. */
  let cameFrom = 0

  const isPlaying = () => status.kind === "playing" || status.kind === "lost"
  const items = () =>
    [...menu.querySelectorAll<HTMLElement>("button, input")].filter(
      (each) => each.getClientRects().length > 0,
    )

  const close = () => {
    if (menu.hidden) return
    menu.hidden = true
    // The next time it starts at the top.
    cameFrom = 0
    // Else the keys would still be for what had them last.
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur()
    }
    onToggle(false)
  }

  const quit = () => {
    const isOnline = status.kind !== "offline"
    if (isOnline) onLeave()
    setTimeout(
      () => {
        onQuit()
        setTimeout(() => open("quit"), REFUSED_MS)
      },
      isOnline ? QUIT_MS : 0,
    )
  }

  const mainScreen = (): Node[] => {
    const go = (to: Screen) => () => {
      cameFrom = items().findIndex((each) => each === document.activeElement)
      show(to)
    }
    const room = status.kind === "waiting" ? `Your room: ${status.code}` : ""
    const online = isPlaying()
      ? button("Leave the online game", "", onLeave)
      : button(room || "Play online", "", go(room ? "room" : "online"))
    const play = isStarted() || isPlaying() ? "Go on" : "Play here"
    return [
      createTitle(),
      element("nav", "", [
        button(play, "main", close),
        ...(isPlaying() ? [] : [online]),
        button("Choose a level", "", go("levels")),
        button("How to play", "", go("help")),
        ...(isPlaying() ? [online] : []),
        button("Quit game", "", quit),
      ]),
      element(
        "footer",
        "",
        withKeys("[↑] [↓] and [Enter], mouse or gamepad   [M] sound"),
      ),
    ]
  }
  const back = () => {
    switch (screen) {
      case "main":
        if (isStarted() || isPlaying()) close()
        break
      case "room":
        // An open room stays open, until it is closed.
        if (status.kind === "waiting") show("main")
        else onLeave()
        break
      default:
        show("main")
    }
  }
  const screens: Record<Screen, () => Node[]> = {
    main: mainScreen,
    levels: () =>
      levelScreen(levels, records, isPlaying(), (level) => {
        close()
        onLevel(level)
      }),
    online: () => onlineScreen(onHost, onJoin),
    room: () => roomScreen(status, close),
    help: helpScreen,
    quit: quitScreen,
  }

  const show = (next: Screen) => {
    screen = next
    const isWaiting = next === "room" && status.kind === "waiting"
    const isGoing = status.kind === "opening" || status.kind === "joining"
    const content = element("div", "screen", screens[next]())
    if (isWaiting) {
      content.append(button("Close the room", "quiet", onLeave))
    }
    if (next !== "main") {
      const name = next === "room" && isGoing ? "Cancel" : "Back"
      content.append(button(name, "quiet", back))
    }
    menu.replaceChildren(content)
    const first = next === "main" ? cameFrom : 0
    ;(items()[first] ?? items()[0])?.focus({ preventScroll: true })
    cameFrom = next === "main" ? 0 : cameFrom
  }
  const open = (next: Screen = "main") => {
    const wasOpen = !menu.hidden
    menu.hidden = false
    show(next)
    if (!wasOpen) onToggle(true)
  }

  const move = (wanted: Move) => {
    const all = items()
    const focused = all.find((each) => each === document.activeElement)
    if (wanted === "back") {
      onMove("back")
      back()
    } else if (!focused) all[0]?.focus()
    else if (wanted === "press") {
      onMove("press")
      if (focused instanceof HTMLInputElement) focused.form?.requestSubmit()
      else focused.click()
    } else {
      const others = all.filter((each) => each !== focused)
      const places = others.map((each) => each.getBoundingClientRect())
      const next = nextInWay(focused.getBoundingClientRect(), places, wanted)
      if (next === null) return
      others[next].focus()
      onMove("go")
    }
  }

  // It comes before the keyboard of the game, which must not hear of these.
  window.addEventListener(
    "keydown",
    (event) => {
      if (menu.hidden || event.metaKey || event.ctrlKey || event.altKey) return
      const isWriting = event.target instanceof HTMLInputElement
      if (event.code === "KeyM" && !isWriting) return
      event.stopImmediatePropagation()
      if (event.code === "Tab") return
      const wanted = moveOfKey(event.code)
      const isWritten = ["KeyW", "KeyA", "KeyS", "KeyD", "Space"].includes(
        event.code,
      )
      const isSideways = wanted === "left" || wanted === "right"
      if (!wanted || (isWriting && (isWritten || isSideways))) return
      event.preventDefault()
      if (event.repeat && (wanted === "press" || wanted === "back")) return
      menu.classList.remove("by-pad")
      move(wanted)
    },
    { capture: true },
  )
  // The mouse and the keys share one mark.
  menu.addEventListener("pointermove", ({ target }) => {
    if (document.activeElement instanceof HTMLInputElement) return
    const over = target instanceof Element && target.closest("button")
    if (over && over !== document.activeElement) {
      over.focus({ preventScroll: true })
    }
  })
  menu.addEventListener("pointerdown", ({ target }) => {
    if (target instanceof Element && target.closest("button")) onMove("press")
  })

  return {
    isOpen: () => !menu.hidden,
    open: () => open(),
    close,
    move(wanted) {
      menu.classList.add("by-pad")
      move(wanted)
    },
    show(next) {
      status = next
      if (isPlaying()) close()
      else if (next.kind === "offline") open()
      else open("room")
    },
  }
}
