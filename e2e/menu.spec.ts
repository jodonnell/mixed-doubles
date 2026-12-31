import { expect, test, type Page } from "@playwright/test"

const open = async (page: Page, path = "/") => {
  await page.goto(path)
  await expect(page.locator("html[data-started]")).toBeAttached()
}
const menuOf = (page: Page) => page.getByRole("dialog", { name: "Menu" })
const focused = (page: Page) => page.locator(":focus")

test("the keyboard goes through the menu, and into the game and back", async ({
  page,
}) => {
  await open(page)
  await expect(focused(page)).toHaveText("Play here")
  await page.keyboard.press("ArrowDown")
  await page.keyboard.press("KeyS")
  await expect(focused(page)).toHaveText("Choose a level")
  await page.keyboard.press("Enter")
  await expect(focused(page)).toContainText("1. ")
  await page.keyboard.press("ArrowRight")
  await expect(focused(page)).toContainText("2. ")
  await page.keyboard.press("Escape")
  await expect(focused(page)).toHaveText("Choose a level")
  await page.keyboard.press("Enter")
  await page.keyboard.press("ArrowRight")
  await page.keyboard.press("Space")
  await expect(menuOf(page)).toBeHidden()

  await page.keyboard.press("Escape")
  await expect(focused(page)).toHaveText("Go on")
  await page.keyboard.press("Escape")
  await expect(menuOf(page)).toBeHidden()
})

test("the mouse goes through the menu", async ({ page }) => {
  await open(page)
  await page.getByRole("button", { name: "How to play" }).click()
  await expect(page.getByText("The view never waits.")).toBeVisible()
  await page.getByRole("button", { name: "Back" }).click()
  await page.getByRole("button", { name: "Play here" }).click()
  await expect(menuOf(page)).toBeHidden()
  await page.getByRole("button", { name: "Menu" }).click()
  await expect(menuOf(page)).toBeVisible()
})

test("a gamepad goes through the menu, and can write a code", async ({
  page,
}) => {
  await page.addInitScript(() => {
    const down = new Set<number>()
    const pad = {
      connected: true,
      axes: [0, 0],
      get buttons() {
        return Array.from({ length: 17 }, (_, i) => ({ pressed: down.has(i) }))
      },
    }
    Object.assign(navigator, { getGamepads: () => [pad] })
    Object.assign(window, { padDown: down })
  })
  await open(page)
  const press = async (button: number) => {
    for (const isDown of [true, false]) {
      await page.evaluate(
        async ([place, next]) => {
          const { padDown } = window as unknown as { padDown: Set<number> }
          if (next) padDown.add(Number(place))
          else padDown.delete(Number(place))
          // Long enough for the game to have looked
          for (let i = 0; i < 3; i += 1) {
            await new Promise((done) => requestAnimationFrame(done))
          }
        },
        [button, isDown],
      )
    }
  }
  const [A, B, DOWN] = [0, 1, 13]
  await press(DOWN)
  await press(A)
  await expect(focused(page)).toHaveText("I'm Jeff")
  await press(DOWN)
  await press(DOWN)
  await press(DOWN)
  await press(A)
  await expect(page.getByLabel("Room code")).toHaveValue(/^\w$/)
  await press(B)
  await press(B)
  await expect(focused(page)).toHaveText("Play online")
})

test("an invite link goes straight into the room", async ({ page }) => {
  await open(page, "/?room=ABC234")
  // There is nobody in it, or no network here. Either way the room comes first.
  await expect(menuOf(page).getByRole("heading")).toHaveText(
    /Joining…|That didn't work/,
  )
  await page.getByRole("button", { name: /Cancel|Back/ }).click()
  await expect(page.getByRole("button", { name: "Play here" })).toBeVisible()
  expect(new URL(page.url()).search).toBe("")
})

test("a reload finds back to the own room", async ({ page }) => {
  await open(page)
  await page.getByRole("button", { name: "Play online" }).click()
  await page.getByRole("button", { name: "I'm Jacob" }).click()
  const room = () =>
    page.evaluate(() => sessionStorage.getItem("shape-happens-room"))
  const before = await room()
  expect(before).toMatch(/ jacob$/)
  await page.reload()
  await expect(menuOf(page).getByRole("heading")).toHaveText(
    /room|That didn't work/,
  )
  expect(await room()).toBe(before)
})

test("quitting closes the window", async ({ page }) => {
  await open(page)
  const [game] = await Promise.all([
    page.waitForEvent("popup"),
    page.evaluate(() => void window.open("/")),
  ])
  await expect(game.locator("html[data-started]")).toBeAttached()
  // It is the last one, and up goes round to it.
  await game.keyboard.press("ArrowUp")
  await expect(focused(game)).toHaveText("Quit game")
  await Promise.all([game.waitForEvent("close"), game.keyboard.press("Enter")])
})

test("a browser that keeps the window open is explained", async ({ page }) => {
  await page.addInitScript(() => (window.close = () => {}))
  await open(page)
  await page.getByRole("button", { name: "Quit game" }).click()
  await expect(menuOf(page).getByRole("heading")).toHaveText(
    "The browser won't let go",
  )
  await page.getByRole("button", { name: "Back" }).click()
  await expect(page.getByRole("button", { name: "Play here" })).toBeVisible()
})
