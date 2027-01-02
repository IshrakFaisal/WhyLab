import { expect, type Page, test } from '@playwright/test'
import { button, check, press, skip, startAt, restingBox, nameTheLaw } from './support'

startAt('/#/ohms-law')

const cells = (page: Page) => page.getByRole('slider', { name: 'Battery cells' })
const contact = (page: Page) => page.getByRole('slider', { name: 'Sliding contact' })

test('a student can go from the mystery to the solved mystery', async ({ page }) => {
  test.slow()
  await check(page, 'Wonder')
  await page.getByText('The long coil', { exact: true }).click()
  await page.getByRole('switch').click()
  await expect(page.getByText('Only the short coil glows.')).toBeVisible()
  await check(page, 'Wonder, answered')
  await button(page, 'Find out why').click()

  await press(cells(page), 'End')
  await press(contact(page), 'Home', 'End')
  await check(page, 'Explore')
  await button(page, 'Make a prediction').click()

  await press(page.getByRole('slider', { name: 'Predicted current at 12 volts' }), 'PageUp', 'PageUp')
  await page.getByText('Halve', { exact: true }).click()
  await check(page, 'Predict')
  await button(page, 'Lock in my predictions').click()
  await button(page, 'Test it on the bench').click()

  await press(cells(page), 'Home')
  for (const key of ['ArrowUp', 'ArrowUp', 'ArrowUp', 'End']) {
    await press(cells(page), key)
    await button(page, /^Record \d/).click()
  }
  await press(contact(page), 'End')
  for (const key of ['End', 'ArrowDown', 'ArrowDown']) {
    await press(cells(page), key)
    await button(page, /^Record \d/).click()
  }
  await expect(page.getByText('With twice the coil it halves')).toBeVisible()
  await check(page, 'Measure')
  await button(page, 'Find the pattern').click()

  const tile = (group: string, value: string) => page.getByRole('group', { name: group }).locator('label', { has: page.locator(`input[value="${value}"]`) })
  await tile('Combine V and I by:', '/').click()
  await tile('First quantity', 'I').click()
  await tile('Operation', '-').click()
  await tile('Second quantity', 'R').click()
  await button(page, /Test it on my/).click()
  await expect(page.getByText('That rule fails at')).toBeVisible()
  await check(page, 'Discover')
  await tile('Operation', '*').click()
  await button(page, /Test it on my/).click()
  await expect(page.getByText('Your rule matches all')).toBeVisible()
  await check(page, 'Discover, found')
  await button(page, 'See why it works').click()

  for (const name of ['What the push does', 'What current counts', 'Join the links', 'Break the rule']) await button(page, name).click()
  await page.getByText('Tungsten', { exact: true }).click()
  await check(page, 'Explain')
  await button(page, 'Put it to use').click()

  await press(contact(page), 'Home', ...Array<string>(6).fill('ArrowRight'))
  await page.getByRole('switch').click()
  await expect(page.getByText('Exactly 1.5 A.')).toBeVisible()
  await check(page, 'Apply')
  await button(page, 'Next job').click()
  await press(cells(page), 'Home', ...Array<string>(4).fill('ArrowUp'))
  await page.getByRole('switch').click()
  await button(page, 'Next job').click()
  await press(contact(page), 'Home', 'ArrowRight')
  await page.getByRole('switch').click()
  await button(page, 'Finish the lesson').click()
  await expect(page.getByRole('heading', { name: 'The mystery, solved' })).toBeFocused()
  await check(page, 'Finished')
  await nameTheLaw(page, { wrong: ['current', 'divided by', 'resistance'], swap: ['divided by', 'times'], law: "Ohm's law", next: 'Go to puzzle 2' })
  await press(contact(page), 'Home')
  await expect(page.getByRole('group', { name: /V equals I times R: 12\.0 volts, 4\.00 amperes, 3 ohms/ })).toBeVisible()
  await page.getByRole('link', { name: 'Go to puzzle 2' }).click()
  await expect(page.getByRole('heading', { name: 'A second coil joins in' })).toBeVisible()
  await page.goBack()
  await expect(page.getByRole('heading', { name: "You found Ohm's law" })).toBeVisible()

  await page.getByRole('link', { name: 'Open the free lab' }).click()
  await expect(page.getByRole('group', { name: /V equals I times R/ })).toBeVisible()
  await check(page, 'Free lab')
})

test('the circuit responds to the pointer: drag the contact, tap the battery', async ({ page }) => {
  await skip(page, 1)
  const knob = contact(page)
  const box = await restingBox(knob)
  const start = { x: box.x + box.width / 2, y: box.y + 20 }
  await page.mouse.move(start.x, start.y)
  await page.mouse.down()
  await page.mouse.move(start.x - 60, start.y, { steps: 6 })
  await page.mouse.up()
  expect(Number(await knob.getAttribute('aria-valuenow'))).toBeLessThan(10)

  const before = Number(await cells(page).getAttribute('aria-valuenow'))
  const stack = await restingBox(cells(page))
  await page.mouse.click(stack.x + stack.width / 2, stack.y + 12)
  expect(Number(await cells(page).getAttribute('aria-valuenow'))).not.toBe(before)
})

test('the prediction marker can be dragged', async ({ page }) => {
  await skip(page, 2)
  const marker = page.getByRole('slider', { name: /Predicted current/ })
  await marker.scrollIntoViewIfNeeded()
  const box = (await marker.boundingBox())!
  await page.mouse.move(box.x + box.width * 0.3, box.y + 20)
  await page.mouse.down()
  await page.mouse.move(box.x + box.width * 0.75, box.y + 20, { steps: 5 })
  await page.mouse.up()
  expect(Number(await marker.getAttribute('aria-valuenow'))).toBeGreaterThan(1.5)
})

test('the bench stays put while its values change', async ({ page }) => {
  await skip(page, 3)
  // Measured from the top of the page, because reaching a control can scroll it.
  const at = () => page.getByRole('navigation', { name: 'Lesson steps' }).evaluate((h) => h.getBoundingClientRect().top + window.scrollY)
  const before = await at()
  await press(cells(page), 'End')
  await press(contact(page), 'Home', 'End')
  expect(Math.abs((await at()) - before)).toBeLessThan(1)
})

test('charge moves, pauses on request, and holds still for reduced motion', async ({ page }) => {
  await skip(page, 1)
  const strip = page.locator('canvas')
  const frame = () => strip.evaluate((c: HTMLCanvasElement) => c.toDataURL())
  const first = await frame()
  await expect.poll(frame).not.toBe(first)
  await button(page, 'Pause animation').click()
  await page.waitForTimeout(150)
  const paused = await frame()
  await page.waitForTimeout(300)
  expect(await frame()).toBe(paused)

  await page.emulateMedia({ reducedMotion: 'reduce' })
  await expect(page.getByRole('button', { name: /animation/ })).toHaveCount(0)
  const still = await frame()
  await page.waitForTimeout(300)
  expect(await frame()).toBe(still)
})
