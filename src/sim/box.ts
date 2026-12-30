export type Box = Readonly<{
  left: number
  right: number
  top: number
  bottom: number
}>

/** Whether two boxes overlap. Touching at an edge doesn't count. */
export const overlaps = (a: Box, b: Box): boolean =>
  a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom
