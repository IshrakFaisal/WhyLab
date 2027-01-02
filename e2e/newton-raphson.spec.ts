import { expect, type Page, test } from '@playwright/test'
import { button, check, nameTheLaw, press, skip, startAt } from './support'

startAt('/')

const dial = (page: Page, name: string, value: number) => page.getByRole('slider', { name, exact: true }).fill(String(value))
const follow = async (page: Page, times = 1) => {
  for (let i = 0; i < times; i += 1) await button(page, 'Follow the line').click()
}

/** Raises the answer step by step until the job is solved. */
async function solve(page: Page, press: string, from: number, to: number, step: number) {
  for (let value = from; value <= to + 1e-9; value += step) {
    await page.getByRole('slider').fill(value.toFixed(2))
    await button(page, press).click()
    if (await button(page, /Next job|Finish the lesson/).count()) return
  }
  throw new Error('no answer was accepted')
}

test('a student can go from four lines to a formula for the next guess', async ({ page }) => {
  test.slow()
  await page.getByRole('link', { name: /Hunting for √2/ }).click()
  await check(page, 'Wonder')
  await page.getByText('About 5').click()
  await follow(page, 4)
  await expect(page.getByText('The counter went 0, 2, 5, 11.')).toBeVisible()
  await expect(page.getByRole('img', { name: /11 decimals right/ })).toBeVisible()
  await check(page, 'Wonder, answered')
  await button(page, 'Choose your own start').click()

  await dial(page, 'Start', 0.5)
  await follow(page, 4)
  await dial(page, 'Start', -2)
  await follow(page, 4)
  await dial(page, 'Start', 0)
  await follow(page)
  await expect(button(page, 'It never comes down')).toBeDisabled()
  await expect(page.getByText('(not done yet)')).toHaveCount(0)
  await check(page, 'Explore')
  await button(page, 'Make a prediction').click()

  await dial(page, 'The line lands at', 1.5)
  await page.getByText('Nearer to the start').click()
  await check(page, 'Predict')
  await button(page, 'Save my predictions').click()
  await button(page, 'Follow the lines').click()
  await follow(page)
  await button(page, 'Curve 2, from 2').click()
  await follow(page)
  await button(page, 'Curve 1, from 3').click()
  await dial(page, 'Start', 1)
  await follow(page)
  await check(page, 'Measure')
  await button(page, 'Find the pattern').click()

  await button(page, 'Try x/2 + 1/x').click()
  await button(page, /Test it on/).click()
  await expect(page.getByText('It got 7 lines right, then this one broke it.')).toBeVisible()
  await check(page, 'Discover, wrong formula')
  await page.getByRole('textbox').fill('x - f/s')
  await button(page, /Test it on/).click()
  await expect(page.getByText(/is right for all \d+ lines/)).toBeVisible()
  await check(page, 'Discover, found')
  await button(page, 'See why it works').click()
  await expect(page.getByRole('heading', { name: 'Why a straight line knows' })).toBeFocused()
})

test('a student can go from the reason to the name of the method', async ({ page }) => {
  test.slow()
  await page.goto('/#/newton-raphson')
  await skip(page, 5)
  await dial(page, 'Zoom', 30)
  await check(page, 'Explain, zoomed in')
  for (const next of ['Use the slope', 'Work out the step', 'Watch the digits']) await button(page, next).click()
  await follow(page, 4)
  await check(page, 'Explain, digits')
  await button(page, 'Find where it fails').click()
  const claim = async (value: string, answer: string) => {
    await page.getByRole('combobox').selectOption(value)
    await button(page, /Test it on/).click()
    await expect(page.getByText(answer)).toBeVisible()
  }
  await claim('any', 'Broken by a level spot.')
  await claim('sloped', 'Broken by a loop.')
  await claim('close', 'No test start broke it.')
  await check(page, 'Explain, where it works')
  await button(page, 'Show me a curve that stands up').click()
  await follow(page, 3)
  await check(page, 'Explain, upright')
  await button(page, 'Put it to use').click()

  await check(page, 'Job 1')
  await solve(page, 'Check my answer', -3, 3, 0.05)
  await button(page, 'Next job').click()
  await solve(page, 'Check my answer', 1, 4, 0.05)
  await button(page, 'Next job').click()
  await solve(page, 'Follow 6 lines', -2.5, 0, 0.5)
  await check(page, 'Job 3, solved')
  await button(page, 'Finish the lesson').click()
  await check(page, 'Solved')
  await nameTheLaw(page, { wrong: ['guess', 'plus', 'height', 'divided by', 'slope'], swap: ['plus', 'minus'], law: 'the Newton–Raphson method', next: 'Go to puzzle 9' })
  await dial(page, 'c', 7)
  await follow(page, 2)
  await check(page, 'The curve at the end')
})

test('the bead can be dragged to a new start', async ({ page }) => {
  await page.goto('/#/newton-raphson/lab')
  await dial(page, 'Start', 2)
  const bead = page.locator('g.cursor-ew-resize')
  const box = (await bead.boundingBox())!
  const [x, y] = [box.x + box.width / 2, box.y + box.height / 2]
  await page.mouse.move(x, y)
  await page.mouse.down()
  await page.mouse.move(x - 60, y, { steps: 5 })
  await page.mouse.up()
  expect(Number(await page.getByRole('slider', { name: 'Start', exact: true }).inputValue())).toBeLessThan(1.8)
})

test('the free lab shows a loop and a runaway', async ({ page }) => {
  await page.goto('/#/newton-raphson/lab')
  await dial(page, 'Start', 0)
  await press(button(page, 'Follow them all'), 'Enter')
  await expect(page.getByText('It repeats 0, 1 for ever.')).toBeVisible()
  await check(page, 'Free lab, loop')
  await page.getByText('arctan x').click()
  await dial(page, 'Start', 1.5)
  await button(page, 'Follow them all').click()
  await expect(button(page, 'Running away')).toBeDisabled()
  await check(page, 'Free lab, runaway')
})

test('the Truth Map shows which starts get lost', async ({ page }) => {
  await page.goto('/#/newton-raphson/truth-map')
  await expect(page.getByText('✗ Claim fails')).toBeVisible()
  await expect(page.getByText('repeats 0, 1 for ever')).toBeVisible()
  await check(page, 'Truth Map, every start')
  await press(page.getByRole('switch'), 'Space')
  await expect(page.getByText('Holds at 0 of 11,552 tested points.')).toBeVisible()
  await check(page, 'Truth Map, upright')
})
