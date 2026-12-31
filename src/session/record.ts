const KEY = "shape-happens-best-4"

export type Record = Readonly<{
  /** The fewest steps that a win took, if there was one. */
  best: () => number | null
  /** Takes a win's steps, and tells whether it is a new record. */
  offer: (steps: number) => boolean
}>

type Kept = Pick<Storage, "getItem" | "setItem">

/** The fastest win at a level on this computer. */
export const createRecord = (storage: Kept, level: number): Record => {
  const key = `${KEY}-${level}`
  let best: number | null = null
  try {
    const steps = Number(storage.getItem(key))
    if (Number.isInteger(steps) && steps > 0) best = steps
  } catch {
    // A browser may refuse to keep anything. Then it lasts as long as the page.
  }
  return {
    best: () => best,
    offer(steps) {
      if (best !== null && steps >= best) return false
      best = steps
      try {
        storage.setItem(key, String(steps))
      } catch {
        // As above
      }
      return true
    },
  }
}
