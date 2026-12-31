import { describe, expect, it } from "vitest"
import { decode, encode, type Message } from "@/src/net/messages"
import {
  createRoomCode,
  linkToRoom,
  parseRoomCode,
  roomInLink,
} from "@/src/net/rooms"
import { MAX_INPUT } from "@/src/session/input"

describe("messages", () => {
  it.each<Message>([
    { kind: "hello", build: "1", guest: "me" },
    { kind: "welcome", who: "jeff", level: 1, checkpoint: null, elapsed: 0 },
    { kind: "refused", why: "full" },
    { kind: "input", input: MAX_INPUT, lead: -3 },
    { kind: "sum", steps: 120, sum: 5 },
    { kind: "leave" },
  ])("arrive as they were sent: $kind", (message) => {
    expect(decode(encode(message))).toEqual(message)
  })

  it.each([
    null,
    7,
    "{",
    "null",
    "{}",
    '{"kind":"input","input":-1,"lead":0}',
    `{"kind":"input","input":${MAX_INPUT + 1},"lead":0}`,
    '{"kind":"welcome","who":"void","level":0,"checkpoint":null,"elapsed":0}',
    " ".repeat(1000),
  ])("are dropped if they are none of ours: %s", (data) => {
    expect(decode(data)).toBeNull()
  })
})

describe("rooms", () => {
  it("are found by the link, and by the code however it is typed", () => {
    const code = createRoomCode()
    const link = linkToRoom("https://example.com/game/?old=1#top", code)
    expect(roomInLink(link)).toBe(code)
    const typed = ` ${code.slice(0, 3).toLowerCase()}-${code.slice(3)} `
    expect(parseRoomCode(typed)).toBe(code)
    expect(parseRoomCode("nope")).toBeNull()
    expect(roomInLink("https://example.com/")).toBeNull()
  })
})
