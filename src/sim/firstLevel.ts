import { PIXEL } from "./units"

/** A little over a third of the speed at which players run. */
export const FIRST_SCROLL_SPEED = 1.5 * PIXEL

const START = [
  "............",
  "............",
  "............",
  "............",
  ".....A.G....",
  "############",
  "############",
]
/** Each can do this alone: two steps and a small pit. */
const WARM_UP = [
  "....................",
  "....................",
  "....................",
  "....................",
  "....##...####.......",
  "###############..###",
  "###############..###",
]
/** Jeff is the bridge, and Jacob pulls him over. */
const PIT = [
  "...............",
  "...............",
  "...............",
  "...............",
  "...............",
  "#####.....#####",
  "#####.....#####",
]
/** Jacob is the shield, and Jeff walks behind him. */
const TUNNEL = [
  "..##############....",
  "..##############....",
  "..##############....",
  "....................",
  "...............C....",
  "####################",
  "####################",
]
/** All of it at once: the bridge, the shield on top of it, and the pull. */
const PIT_IN_TUNNEL = [
  "..################....",
  "..################....",
  "..################....",
  "......................",
  ".................C....",
  "#######.....##########",
  "#######.....##########",
]
/** It goes on for a whole view, for the finish to come into sight. */
const END = [
  "............................",
  "............................",
  "............................",
  "............................",
  ".....F......................",
  "############################",
  "############################",
]
const SECTIONS = [START, WARM_UP, PIT, TUNNEL, PIT, PIT_IN_TUNNEL, END]

const ground = START.map((_, row) =>
  SECTIONS.map((section) => section[row]).join(""),
)
/** What is in the top row goes on up to the top of the view. */
const ROWS_ABOVE = 4

/** The level to find out with whether the game is fun. */
export const FIRST_LEVEL: readonly string[] = [
  ...Array.from({ length: ROWS_ABOVE }, () => ground[0]),
  ...ground,
]
