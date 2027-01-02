import { expect, type Page, test } from '@playwright/test'
import { button, check, press, skip, startAt, restingBox, nameTheLaw } from './support'

startAt('/')

const contact = (page: Page, branch: 1 | 2) => page.getByRole('slider', { name: `Branch ${branch} contact` })
const toggle = (page: Page, name: string) => page.getByRole('switch', { name }).click()
const steps = (times: number) => ['Home', ...Array<string>(times).fill('ArrowRight')]
const meter = (page: Page, name: string) => page.getByRole('img', { name })
const openLesson = (page: Page) => page.getByRole('link', { name: /A second coil joins in/ }).click()

test('a student can go from the second coil to the current law', async ({ page }) => {
  test.slow()
  await check(page, 'Home')
  await openLesson(page)
  await check(page, 'Wonder')
  await page.getByText('It dims', { exact: true }).click()
  await toggle(page, 'Branch 2 switch')
  await expect(meter(page, 'Main current: 6.00 A')).toBeVisible()
  await check(page, 'Wonder, answered')
  await button(page, 'Follow the current').click()

  await press(contact(page, 2), 'End', 'Home')
  await check(page, 'Explore')
  await button(page, 'Make a prediction').click()

  await press(page.getByRole('slider', { name: /Branch 1, 10/ }), 'End')
  await page.getByText('The same', { exact: true }).click()
  await check(page, 'Predict')
  await button(page, 'Lock in my predictions').click()
  await button(page, 'Test it on the bench').click()

  await toggle(page, 'Main switch')
  const record = () => button(page, 'Record all four meters').click()
  await record()
  await expect(page.getByText('They read 1.20 A and 0.60 A')).toBeVisible()
  for (const [branch, key] of [[1, 'Home'], [2, 'Home'], [1, 'End']] as const) {
    await press(contact(page, branch), key)
    await record()
  }
  await check(page, 'Measure')
  await button(page, 'Find the pattern').click()

  const sign = (current: string, value: string) =>
    page.getByRole('group', { name: current }).locator('label', { has: page.locator(`input[value="${value}"]`) }).click()
  await sign('Main current', '1')
  await sign('Branch 1 current', '-1')
  await expect(page.getByText('Not yet.')).toBeVisible()
  await check(page, 'Discover')
  await sign('Branch 2 current', '-1')
  await expect(page.getByText("Kirchhoff's current law")).toBeVisible()
  await check(page, 'Discover, found')
  await button(page, 'See why it works').click()

  for (const name of ['Where charge can go', 'Why it can’t stay', 'Join the links']) await button(page, name).click()
  await check(page, 'Explain')
  await button(page, 'Break the rule').click()
  await button(page, 'Play').click()
  await expect(page.getByText('Arriving and leaving still differ.')).toBeVisible()
  await button(page, 'Pause').click()
  await check(page, 'Explain, capacitor')
  await button(page, 'Put it to use').click()

  await check(page, 'Apply, broken meter')
  await page.getByText('Leaving', { exact: true }).click()
  await press(page.getByRole('slider', { name: 'Current' }), ...Array<string>(10).fill('ArrowRight'))
  await button(page, 'Check my answer').click()
  await expect(page.getByText('Balanced.')).toBeVisible()
  await button(page, 'Next job').click()
  await press(contact(page, 2), ...steps(6))
  await toggle(page, 'Main switch')
  await check(page, 'Apply, fuse')
  await button(page, 'Next job').click()
  await press(contact(page, 1), ...steps(6))
  await press(contact(page, 2), ...steps(18))
  await toggle(page, 'Main switch')
  await button(page, 'Finish the lesson').click()
  await expect(page.getByRole('heading', { name: 'The mystery, solved' })).toBeFocused()
  await check(page, 'Finished')
  await nameTheLaw(page, { wrong: ['branch 1', 'minus', 'branch 2'], swap: ['minus', 'plus'], law: "Kirchhoff's current law", next: 'Go to puzzle 3' })

  await page.getByRole('link', { name: 'Open the free lab' }).click()
  await expect(page.getByRole('group', { name: /Main current equals branch 1/ })).toBeVisible()
  await record()
  await check(page, 'Free lab')
  await page.getByRole('link', { name: 'Truth Map', exact: true }).click()
  await expect(page.getByRole('img', { name: /1,854 of 14,400/ })).toBeVisible()
  await check(page, 'Truth Map')
  await page.getByRole('link', { name: 'WhyLab' }).click()
  await expect(page.getByText("Solved: Kirchhoff's current law")).toBeVisible()
})

test('each contact can be dragged, and moves only its own branch', async ({ page }) => {
  await openLesson(page)
  await skip(page, 1)
  const box = await restingBox(contact(page, 1))
  await page.mouse.move(box.x + box.width / 2, box.y + 15)
  await page.mouse.down()
  await page.mouse.move(box.x + box.width / 2 - 30, box.y + 15, { steps: 5 })
  await page.mouse.up()
  expect(Number(await contact(page, 1).getAttribute('aria-valuenow'))).toBeLessThan(10)
  await expect(contact(page, 2)).toHaveAttribute('aria-valuenow', '10')
})

test('no control on the bench covers another', async ({ page }) => {
  await page.goto('/#/kcl/lab')
  const controls = page.getByRole('group', { name: 'Circuit with two branches' }).locator('[role=slider], [role=switch]')
  // Both contacts at both ends, where they come closest to the meters, switches and each other.
  for (const key of ['Home', 'End']) {
    for (const branch of [1, 2] as const) await press(contact(page, branch), key)
    for (const control of await controls.all()) {
      const name = await control.getAttribute('aria-label')
      const reachable = await control.evaluate((element) => {
        const r = element.getBoundingClientRect()
        const top = document.elementFromPoint(r.x + r.width / 2, r.y + Math.min(20, r.height / 2))
        return top !== null && element.contains(top)
      })
      expect(reachable, `${name} with the contacts at ${key}`).toBe(true)
    }
  }
})

test('the fork holds still when paused or when motion is reduced', async ({ page }) => {
  await openLesson(page)
  await skip(page, 1)
  const frame = () => page.locator('canvas').evaluate((c: HTMLCanvasElement) => c.toDataURL())
  const first = await frame()
  await expect.poll(frame).not.toBe(first)
  await button(page, 'Pause animation').click()
  await page.waitForTimeout(150)
  const paused = await frame()
  await page.waitForTimeout(300)
  expect(await frame()).toBe(paused)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await expect(page.getByRole('button', { name: /animation/ })).toHaveCount(0)
})
