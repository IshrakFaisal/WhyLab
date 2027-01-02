import { expect, type Page, test } from '@playwright/test'
import { button, check, press, skip, startAt, restingBox, nameTheLaw } from './support'

startAt('/')

const contact = (page: Page, coil: 1 | 2 | 3) => page.getByRole('slider', { name: `Coil ${coil} contact` })
const toggle = (page: Page) => page.getByRole('switch').click()
const steps = (times: number) => ['Home', ...Array<string>(times).fill('ArrowRight')]
const meter = (page: Page, name: string) => page.getByRole('img', { name })
const openLesson = (page: Page) => page.getByRole('link', { name: /The dead circuit/ }).click()

test('a student can go from the dead circuit to the voltage law', async ({ page }) => {
  test.slow()
  await check(page, 'Home')
  await openLesson(page)
  await check(page, 'Wonder')
  await page.getByText('0 V', { exact: true }).click()
  await button(page, 'Touch the probes to the gap').click()
  await expect(meter(page, 'Switch voltage: 12.00 V')).toBeVisible()
  await check(page, 'Wonder, answered')
  await button(page, 'Follow the voltage').click()

  await toggle(page)
  await press(contact(page, 1), ...steps(7))
  await expect(meter(page, 'Coil 1 voltage: 6.00 V')).toBeVisible()
  await check(page, 'Explore')
  await button(page, 'Make a prediction').click()

  for (const coil of [1, 2, 3]) await press(page.getByRole('slider', { name: `Coil ${coil}, ` }), ...Array<string>(8).fill('ArrowRight'))
  await check(page, 'Predict')
  await button(page, 'Lock in my predictions').click()
  await button(page, 'Test it on the bench').click()

  await toggle(page)
  const record = () => button(page, 'Record the voltages').click()
  await record()
  await expect(page.getByText('You predicted 4, 4, 4 V.')).toBeVisible()
  await press(contact(page, 3), 'End')
  await record()
  await press(contact(page, 1), 'End')
  await record()
  await press(page.getByRole('slider', { name: /Battery/ }), 'ArrowDown')
  await record()
  await check(page, 'Measure')
  await button(page, 'Find the pattern').click()

  const sign = (part: string, value: string) =>
    page.getByRole('group', { name: part, exact: true }).locator('label', { has: page.locator(`input[value="${value}"]`) }).click()
  await sign('Battery', '1')
  await sign('Coil 1', '-1')
  await sign('Coil 2', '-1')
  await sign('Coil 3', '1')
  await expect(page.getByText('Not yet.')).toBeVisible()
  await check(page, 'Discover')
  await sign('Coil 3', '-1')
  await expect(page.getByText("Kirchhoff's voltage law")).toBeVisible()
  await button(page, 'Walk the other way').click()
  await check(page, 'Discover, found')
  await button(page, 'See why it works').click()

  for (const name of ['What a place remembers', 'Go all the way round', 'Why the shares differ']) await button(page, name).click()
  await check(page, 'Explain')
  await button(page, 'Break the rule').click()
  await press(page.getByRole('slider', { name: /How fast/ }), 'End')
  await expect(meter(page, 'Bottom coil voltage: 3.00 V')).toBeVisible()
  await check(page, 'Explain, magnet')
  await button(page, 'Put it to use').click()

  await press(page.getByRole('slider', { name: /Bottom coil/ }), ...Array<string>(8).fill('ArrowRight'))
  await button(page, 'Check my answer').click()
  await expect(page.getByText('Back to the start, level.')).toBeVisible()
  await check(page, 'Apply, two batteries')
  await button(page, 'Next job').click()
  await press(contact(page, 3), ...steps(2))
  await toggle(page)
  await check(page, 'Apply, sensor')
  await button(page, 'Next job').click()
  await press(page.getByRole('slider', { name: /Battery/ }), 'ArrowDown', 'ArrowDown')
  for (const coil of [1, 2, 3] as const) await press(contact(page, coil), ...steps(coil))
  await toggle(page)
  await button(page, 'Finish the lesson').click()
  await expect(page.getByRole('heading', { name: 'The mystery, solved' })).toBeFocused()
  await check(page, 'Finished')
  await nameTheLaw(page, { wrong: ['coil 1', 'plus', 'coil 2', 'minus', 'coil 3'], swap: ['minus', 'plus'], law: "Kirchhoff's voltage law", next: 'Go to puzzle 4' })

  await page.getByRole('link', { name: 'Open the free lab' }).click()
  await expect(page.getByRole('group', { name: /Battery voltage equals coil 1/ })).toBeVisible()
  await record()
  await check(page, 'Free lab')
  await page.getByRole('link', { name: 'Truth Map', exact: true }).click()
  await expect(page.getByRole('img', { name: /1,028 of 14,400/ })).toBeVisible()
  await check(page, 'Truth Map')
  await page.getByRole('link', { name: 'WhyLab' }).click()
  await expect(page.getByText("Solved: Kirchhoff's voltage law")).toBeVisible()
})

test('a contact can be dragged, and moves only its own coil', async ({ page }) => {
  await openLesson(page)
  await skip(page, 1)
  const box = await restingBox(contact(page, 2))
  await page.mouse.move(box.x + box.width / 2, box.y + 12)
  await page.mouse.down()
  await page.mouse.move(box.x + box.width / 2 + 25, box.y + 12, { steps: 5 })
  await page.mouse.up()
  expect(Number(await contact(page, 2).getAttribute('aria-valuenow'))).toBeGreaterThan(4)
  for (const other of [1, 3] as const) await expect(contact(page, other)).toHaveAttribute('aria-valuenow', '4')
})

test('no control on the bench covers another', async ({ page }) => {
  await page.goto('/#/kvl/lab')
  const controls = page.getByRole('group', { name: 'Circuit with three coils in a chain' }).locator('[role=slider], [role=switch]')
  // Neighbouring contacts come closest when one is at its far end and the next at its near end.
  for (const ends of [['End', 'Home', 'End'], ['Home', 'End', 'Home'], ['End', 'End', 'End']]) {
    for (const coil of [1, 2, 3] as const) await press(contact(page, coil), ends[coil - 1]!)
    for (const control of await controls.all()) {
      const name = await control.getAttribute('aria-label')
      const reachable = await control.evaluate((element) => {
        const r = element.getBoundingClientRect()
        const top = document.elementFromPoint(r.x + r.width / 2, r.y + Math.min(12, r.height / 2))
        return top !== null && element.contains(top)
      })
      expect(reachable, `${name} with the contacts at ${ends.join()}`).toBe(true)
    }
  }
})

test('the loop and its walker hold still when paused or when motion is reduced', async ({ page }) => {
  await openLesson(page)
  await skip(page, 1)
  await toggle(page)
  await expect(meter(page, 'Current: 1.00 A')).toBeVisible()
  const walker = page.getByRole('img', { name: /Voltage along the loop/ }).locator('g[transform]')
  const electron = page.locator('g.fill-amp > circle').first()
  const frame = async () => `${await electron.getAttribute('transform')} ${await walker.getAttribute('transform')}`
  await page.waitForTimeout(600)
  for (const moving of [electron, walker]) {
    const first = await moving.getAttribute('transform')
    await expect.poll(() => moving.getAttribute('transform')).not.toBe(first)
  }
  await button(page, 'Pause animation').click()
  await page.waitForTimeout(150)
  const paused = await frame()
  await page.waitForTimeout(300)
  expect(await frame()).toBe(paused)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await expect(page.getByRole('button', { name: /animation/ })).toHaveCount(0)
})
