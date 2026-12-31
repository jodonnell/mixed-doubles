import type { Status } from "@/src/net/online"
import { linkToRoom, parseRoomCode, ROOM_LETTERS } from "@/src/net/rooms"
import type { Record as BestOf } from "@/src/session/record"
import { STEPS_PER_SECOND } from "@/src/sim/pace"
import type { Who } from "@/src/sim/world"
import { button, element, withKeys } from "./dom"
import { NAMES } from "./names"

const FAILURES = {
  taken: "That room is still open somewhere else. Try again.",
  nobody: "Nobody is in that room. Is the other page still open?",
  blocked: "Your networks won't connect directly. Try a phone hotspot.",
  offline: "The connection failed. Check the internet, and try again.",
  build: "One of you has an older version. Both reload the page.",
  full: "That room is full.",
}

const text = (words: string, className = "") => element("p", className, words)
const title = (words: string) => element("h2", "", words)

/** A card for each level, with what was reached in it on this computer. */
export const levelScreen = (
  names: readonly string[],
  records: readonly BestOf[],
  isOnline: boolean,
  onLevel: (level: number) => void,
): Node[] => {
  const cards = names.map((name, i) => {
    const [best, stars] = [records[i].best(), records[i].stars()]
    const row = element("span", "stars", [
      element("b", "", "★".repeat(stars)),
      element("i", "", "★".repeat(3 - stars)),
    ])
    row.ariaLabel = `${stars} of 3 stars`
    const time =
      best === null
        ? "Not finished yet"
        : `Best time ${(best / STEPS_PER_SECOND).toFixed(1)} s`
    return button(
      [
        element("strong", "", `${i + 1}. ${name}`),
        row,
        element("small", "", time),
      ],
      "level",
      () => onLevel(i),
    )
  })
  return [
    title("World 1: The Overgrowth"),
    ...(isOnline ? [text("You choose for both of you.")] : []),
    element("div", "levels", cards),
  ]
}

const LETTERS_IN_ROW = 8

/** To open a room, or to join one by its code. */
export const onlineScreen = (
  onHost: (who: Who) => void,
  onJoin: (code: string) => void,
): Node[] => {
  const code = element("input", "")
  code.placeholder = "Room code"
  code.ariaLabel = "Room code"
  code.maxLength = 12
  code.autocomplete = "off"
  code.spellcheck = false
  const problem = text("", "problem")
  const form = element("form", "row", [code])
  const join = element("button", "", "Join")
  form.append(join)
  form.addEventListener("submit", (event) => {
    event.preventDefault()
    const parsed = parseRoomCode(code.value)
    if (parsed) onJoin(parsed)
    else problem.textContent = "A code has 6 letters and digits."
  })
  const type = (letter: string) => {
    code.value += letter
    if (parseRoomCode(code.value)) join.focus()
  }
  /** A gamepad has no other way to write. */
  const letters = element("div", "letters pad-only", [
    ...[...ROOM_LETTERS].map((letter) =>
      button(letter, "", () => type(letter)),
    ),
    button("⌫", "", () => (code.value = code.value.slice(0, -1))),
  ])
  letters.style.setProperty("--columns", String(LETTERS_IN_ROW))
  return [
    title("Play online"),
    text("Open a room, and send the other player its link. Who are you?"),
    element("div", "row", [
      button("I'm Jeff", "jeff", () => onHost("jeff")),
      button("I'm Jacob", "jacob", () => onHost("jacob")),
    ]),
    text("Or join a room with its code:"),
    form,
    problem,
    letters,
  ]
}

const inviteTo = (code: string, onPlay: () => void): Node[] => {
  const link = linkToRoom(location.href, code)
  // The desktop game has no address that others could open.
  const isWeb = location.protocol.startsWith("http")
  const copy = button(isWeb ? "Copy the link" : "Copy the code", "main", () => {
    navigator.clipboard.writeText(isWeb ? link : code).then(
      () => (copy.textContent = "Copied!"),
      () => (copy.textContent = "Copy it by hand:"),
    )
  })
  return [
    title("Your room is open"),
    text("Send this to the other player:"),
    element("strong", "code", code),
    ...(isWeb ? [text(link, "link")] : []),
    copy,
    button("Play here while you wait", "", onPlay),
    text("The game starts as soon as they come."),
  ]
}

/** How it goes with the room, while nobody plays in it. */
export const roomScreen = (status: Status, onPlay: () => void): Node[] => {
  switch (status.kind) {
    case "opening":
      return [title("Opening a room…")]
    case "joining":
      return [title("Joining…")]
    case "waiting":
      return inviteTo(status.code, onPlay)
    case "left":
      return [title("The other one left."), text("It wasn't you. Probably.")]
    case "failed":
      return [title("That didn't work"), text(FAILURES[status.why])]
    default:
      return []
  }
}

const HELP: Record<Who, readonly string[]> = {
  jeff: [
    "[A] [D] run, [W] jump",
    "[Q] ladder: Jacob climbs it",
    "[S] bridge: it spans a pit",
    "[F] spring: it throws Jacob up",
    "[E] pull Jacob to you",
  ],
  jacob: [
    "[←] [→] run, [↑] jump",
    "[↓] shield: stops shots and rocks",
    "[,] glider: carries Jeff along",
    "[.] ball: smashes barriers",
    "[/] pull Jeff to you",
  ],
}
const ROLES: Record<Who, string> = {
  jeff: "holds still, and helps",
  jacob: "keeps moving, and protects",
}

export const helpScreen = (): Node[] => [
  title("How to play"),
  text(
    "The view never waits. Get both of you to the flag. If one is lost, both go on from the last checkpoint.",
  ),
  element(
    "div",
    "help",
    (["jeff", "jacob"] as const).map((who) =>
      element("section", who, [
        element("h3", "", `${NAMES[who]} ${ROLES[who]}`),
        ...HELP[who].map((each) => element("p", "", withKeys(each))),
      ]),
    ),
  ),
  text("Hold the button of a form for as long as you need the form."),
  element(
    "p",
    "",
    withKeys(
      "Gamepad: [A] jump, [X] [Y] [B] forms, shoulder buttons pull. A single one is Jacob's.",
    ),
  ),
  element(
    "p",
    "",
    withKeys("[R] checkpoint   [T] start over   [P] pause   [M] sound"),
  ),
]

/** A browser closes only a window that has shown nothing but the game. */
export const quitScreen = (): Node[] => [
  title("The browser won't let go"),
  text("It only lets you close this window yourself:"),
  element(
    "p",
    "",
    withKeys("[Alt] + [F4], or [⌘] + [Q] on a Mac. In Steam: Exit game."),
  ),
]
