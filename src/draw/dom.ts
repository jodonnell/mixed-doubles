export const element = <K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className: string,
  content: string | readonly Node[] = "",
): HTMLElementTagNameMap[K] => {
  const made = document.createElement(tag)
  made.className = className
  if (typeof content === "string") made.textContent = content
  else made.append(...content)
  return made
}

export const button = (
  content: string | readonly Node[],
  className: string,
  onClick: () => void,
): HTMLButtonElement => {
  const made = element("button", className, content)
  made.type = "button"
  made.addEventListener("click", onClick)
  return made
}

/** Words in which `[S]` is a key, as on the signs. */
export const withKeys = (words: string): Node[] =>
  words
    .split(/(\[[^\]]+\])/)
    .map((part) =>
      part.startsWith("[")
        ? element("kbd", "", part.slice(1, -1))
        : document.createTextNode(part),
    )
