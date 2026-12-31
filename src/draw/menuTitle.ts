import type { Who } from "@/src/sim/world"
import { element } from "./dom"

const HATS: Record<Who, string> = {
  jeff: `<path d="M8 38a32 28 0 0 1 64 0z" fill="#ffdd4a"/><path d="M4 38h72" stroke-linecap="round" stroke-width="8"/>`,
  jacob: `<path d="M34 12q-2-12 12-10q-4 5 0 10" fill="#ff5d5d"/><path d="M8 40a32 30 0 0 1 64 0z" fill="#d5e3f0"/><path d="M8 40h64"/>`,
}
const BODIES: Record<Who, string> = { jeff: "#ff9f2e", jacob: "#3fc1ff" }

/** One of the two, who looks at the name between them. */
const portrait = (who: Who): HTMLElement => {
  const box = element("div", `portrait ${who}`)
  const look = who === "jeff" ? 3 : -3
  const eye = (x: number) =>
    `<circle cx="${x}" cy="54" r="9" fill="#fff"/>` +
    `<circle cx="${x + look}" cy="55" r="4" fill="#1c1530" stroke="none"/>`
  box.innerHTML =
    `<svg viewBox="0 0 80 100" stroke="#1c1530" stroke-width="4">` +
    `<rect x="18" y="84" width="16" height="12" rx="6" fill="${BODIES[who]}"/>` +
    `<rect x="46" y="84" width="16" height="12" rx="6" fill="${BODIES[who]}"/>` +
    `<rect x="8" y="20" width="64" height="70" rx="26" fill="${BODIES[who]}"/>` +
    `${HATS[who]}${eye(30)}${eye(50)}` +
    `<path d="M32 71q8 8 16 0" fill="none" stroke-linecap="round"/></svg>`
  return box
}

/** The name of the game with both beside it. Its letters can't keep still here either. */
export const createTitle = (): HTMLElement => {
  const letters = [..."SHAPE HAPPENS"].map((letter, i) => {
    const each = element("span", letter === " " ? "gap" : "", letter)
    each.style.setProperty("--i", String(i))
    return each
  })
  const name = element("h1", "logo", letters)
  name.ariaLabel = "Shape Happens"
  return element("header", "", [portrait("jeff"), name, portrait("jacob")])
}
