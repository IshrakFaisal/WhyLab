import { expect, type Page, test } from '@playwright/test'
import { button, check, press, skip, startAt, restingBox, nameTheLaw } from './support'

startAt('/')

const slider = (page: Page, name: string | RegExp) => page.getByRole('slider', { name })
const toggle = (page: Page) => page.getByRole('switch').first().click()
const right = (times: number) => Array<string>(times).fill('ArrowRight')
const load = (ohms: number) => ['Home', ...right(ohms)]
const coil = (ohms: number) => load(ohms - 1)
const meter = (page: Page, name: string) => page.getByRole('img', { name })
const openLesson = (page: Page) => page.getByRole('link', { name: /A wire across the box/ }).click()

test('a student can go from a shorted box to the theorem', async ({ page }) => {
  test.slow()
  await openLesson(page)
  await page.getByRole('group', { name: /How much current/ }).getByText('1 A').click()
  await check(page, 'Wonder')
  await button(page, 'Join the terminals').click()
  await expect(meter(page, 'Box A current: 3.00 A')).toBeVisible()
  await check(page, 'Wonder, answered')
  await button(page, 'Connect real loads').click()

  for (const ohms of [12, 2, 20, 4]) await press(slider(page, 'Box A load'), ...load(ohms))
  await expect(page.getByText(/exactly half goes missing/)).toBeVisible()
  await check(page, 'Explore')
  await button(page, 'Make a prediction').click()

  await press(slider(page, /Current once/), ...right(3))
  await check(page, 'Predict')
  await button(page, 'Lock in my prediction').click()
  await button(page, 'Test it on the bench').click()

  const record = () => button(page, 'Record the reading').click()
  await toggle(page)
  await record()
  for (const ohms of [2, 4, 20, 0]) {
    await press(slider(page, 'Box A load'), ...load(ohms))
    await record()
  }
  await check(page, 'Measure')
  await button(page, 'Find the pattern').click()

  await press(slider(page, 'Steady source'), 'ArrowUp', 'ArrowUp')
  await expect(page.getByText('Your source is right.')).toBeVisible()
  await check(page, 'Discover')
  await press(slider(page, 'Your box hidden coil'), ...coil(4))
  await expect(page.getByText("Norton's theorem")).toBeVisible()
  await check(page, 'Discover, found')
  await button(page, 'See why it works').click()

  await check(page, 'Explain, wire')
  await button(page, 'Find the missing current').click()
  await check(page, 'Explain, balance')
  await button(page, 'Find the 4 Ω').click()
  await expect(meter(page, 'Your box resistance: 4.00 Ω')).toBeVisible()
  await check(page, 'Explain, sources off')
  await button(page, 'Compare all three').click()
  await check(page, 'Explain, three boxes')
  await button(page, 'Break the rule').click()
  await check(page, 'Explain, solar panel')
  await button(page, 'Put it to use').click()

  await press(slider(page, /Current through/), ...right(5))
  await button(page, 'Check my answer').click()
  await expect(page.getByText('The supply agrees.')).toBeVisible()
  await check(page, 'Apply, supply')
  await button(page, 'Next job').click()
  await check(page, 'Apply, replace')
  await press(slider(page, 'Steady source'), 'Home', ...right(3))
  await press(slider(page, 'Your box hidden coil'), ...coil(2))
  await toggle(page)
  await button(page, 'Next job').click()
  await press(slider(page, 'Driver load'), ...load(3))
  await toggle(page)
  await check(page, 'Apply, driver')
  await button(page, 'Finish the lesson').click()
  await expect(page.getByRole('heading', { name: 'The mystery, solved' })).toBeFocused()
  await check(page, 'Finished')
  await nameTheLaw(page, { wrong: ['source', 'minus', 'terminals', 'times', 'coil'], swap: ['times', 'divided by'], law: "Norton's theorem", next: 'Go to puzzle 6' })

  await page.getByRole('link', { name: 'Open the free lab' }).click()
  await expect(page.getByRole('group', { name: /equals steady source minus/ })).toBeVisible()
  await check(page, 'Free lab')
  await page.getByRole('link', { name: 'Truth Map', exact: true }).click()
  await expect(page.getByRole('img', { name: /1,844 of 14,400/ })).toBeVisible()
  await page.getByRole('switch').click()
  await check(page, 'Truth Map')
  await page.getByRole('link', { name: 'WhyLab' }).click()
  await expect(page.getByText("Solved: Norton's theorem")).toBeVisible()
  await check(page, 'Home')
})

test('the source can be tapped and dragged, and the load dragged down to plain wire', async ({ page }) => {
  await page.goto('/#/norton/lab')
  const source = slider(page, 'Steady source')
  const amps = async () => Number(await source.getAttribute('aria-valuenow'))
  const box = await restingBox(source)
  const x = box.x + box.width / 2
  await page.mouse.click(x, box.y + box.height * 0.2)
  expect(await amps()).toBe(2.5)
  await page.mouse.click(x, box.y + box.height * 0.8)
  expect(await amps()).toBe(2)
  const middle = box.y + box.height / 2
  await page.mouse.move(x, middle)
  await page.mouse.down()
  await page.mouse.move(x, middle - box.height * 0.4, { steps: 5 })
  await page.mouse.up()
  expect(await amps()).toBeGreaterThan(2.5)

  const grip = await restingBox(slider(page, 'Box A load'))
  await page.mouse.move(grip.x + grip.width / 2, grip.y + 14)
  await page.mouse.down()
  await page.mouse.move(0, grip.y + 14, { steps: 5 })
  await page.mouse.up()
  await expect(slider(page, 'Your box load')).toHaveAttribute('aria-valuenow', '0')
  await expect(meter(page, 'Box A current: 3.00 A')).toBeVisible()
})

test('no control on the bench covers another', async ({ page }) => {
  await page.goto('/#/norton/lab')
  const controls = page.getByRole('group', { name: /Two boxes/ }).locator('[role=slider], [role=switch]')
  await expect(controls).toHaveCount(6)
  for (const end of ['Home', 'End']) {
    await press(slider(page, 'Box A load'), end)
    await press(slider(page, 'Your box hidden coil'), end)
    for (const control of await controls.all()) {
      const name = await control.getAttribute('aria-label')
      const reachable = await control.evaluate((element) => {
        const r = element.getBoundingClientRect()
        const top = document.elementFromPoint(r.x + r.width / 2, r.y + Math.min(14, r.height / 2))
        return top !== null && element.contains(top)
      })
      expect(reachable, `${name} with the contacts at ${end}`).toBe(true)
    }
  }
})

test('charge holds still when paused or when motion is reduced', async ({ page }) => {
  await openLesson(page)
  await skip(page, 1)
  const electron = page.locator('g.fill-amp > circle').first()
  const place = () => electron.getAttribute('transform')
  const first = await place()
  await expect.poll(place).not.toBe(first)
  await button(page, 'Pause animation').click()
  await page.waitForTimeout(150)
  const paused = await place()
  await page.waitForTimeout(300)
  expect(await place()).toBe(paused)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await expect(page.getByRole('button', { name: /animation/ })).toHaveCount(0)
})
