/** Without those that look alike. */
export const ROOM_LETTERS = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"
const LENGTH = 6
const PARAMETER = "room"

export const createRoomCode = (): string => {
  let code = ""
  while (code.length < LENGTH) {
    const [byte] = crypto.getRandomValues(new Uint8Array(1))
    // The last few would favour the first letters.
    if (byte < 256 - (256 % ROOM_LETTERS.length))
      code += ROOM_LETTERS[byte % ROOM_LETTERS.length]
  }
  return code
}

/** Reads a code as it was typed. It is missing if it can't be one. */
export const parseRoomCode = (typed: string): string | null => {
  const code = typed.replace(/[\s-]/g, "").toUpperCase()
  const isCode =
    code.length === LENGTH &&
    [...code].every((each) => ROOM_LETTERS.includes(each))
  return isCode ? code : null
}

export const linkToRoom = (page: string, code: string): string => {
  const url = new URL(page)
  url.search = ""
  url.hash = ""
  url.searchParams.set(PARAMETER, code)
  return url.href
}

export const roomInLink = (page: string): string | null =>
  parseRoomCode(new URL(page).searchParams.get(PARAMETER) ?? "")
