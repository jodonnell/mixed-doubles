const KEY = "shape-happens-best-5"

export type Record = Readonly<{
  /** The fewest steps that a win took, if there was one. */
  best: () => number | null
  /** The most stars of a win. Without a win there are none. */
  stars: () => number
  /** Takes a win, and tells whether it is the fastest one. */
  offer: (steps: number, stars: number) => boolean
}>

type Kept = Pick<Storage, "getItem" | "setItem">

/** What was best at a level on this computer. Time and stars may be of two wins. */
export const createRecord = (storage: Kept, level: number): Record => {
  const key = `${KEY}-${level}`
  let best: number | null = null
  let stars = 0
  try {
    const kept = JSON.parse(storage.getItem(key) ?? "null")
    if (Number.isInteger(kept?.best) && Number.isInteger(kept.stars)) {
      ;({ best, stars } = kept)
    }
  } catch {
    // A browser may refuse to keep anything. Then it lasts as long as the page.
  }
  return {
    best: () => best,
    stars: () => stars,
    offer(steps, earned) {
      const isFastest = best === null || steps < best
      if (isFastest) best = steps
      stars = Math.max(stars, earned)
      try {
        storage.setItem(key, JSON.stringify({ best, stars }))
      } catch {
        // As above
      }
      return isFastest
    },
  }
}
