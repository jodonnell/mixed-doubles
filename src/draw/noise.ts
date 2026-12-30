/** A number from 0 to 1 that looks random, and is the same each time for a place. */
export const noise = (x: number, y = 0): number => {
  const value = Math.sin(x * 127.1 + y * 311.7) * 43758.5453
  return value - Math.floor(value)
}
