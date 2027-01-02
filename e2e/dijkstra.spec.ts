import { expect, type Page, test } from '@playwright/test'
import { button, check, press, startAt } from './support'

startAt('/')

const town = (page: Page, name: string) => button(page, new RegExp(`(Drive to|Lock|Go back to) ${name}\\.`)).press('Enter')
const towns = async (page: Page, names: string) => {
  for (const name of names) await town(page, name)
}

/** Raises the last slider one coin at a time until the job is solved. */
async function solve(page: Page, label: string) {
  const slider = page.getByRole('slider').last()
  for (let coins = 1; coins <= 30; coins += 1) {
    await slider.fill(String(coins))
    await button(page, label).click()
    if (await button(page, /Next job|Finish the lesson/).count()) return
  }
  throw new Error('no answer was accepted')
}

test('a student can go from 21 routes to the algorithm', async ({ page }) => {
  test.slow()
  await page.getByRole('link', { name: /Twenty-one routes/ }).click()
  await check(page, 'Wonder')
  await page.getByText('Take the route with the fewest roads').click()
  await check(page, 'Wonder, answered')
  await button(page, 'Drive it yourself').click()
  await towns(page, 'CDBEG')
  await check(page, 'Explore')
  await button(page, 'Make a prediction').click()
  await page.getByText('C, at 2').click()
  await page.getByRole('slider').fill('5')
  await check(page, 'Predict')
  await button(page, 'Save my predictions').click()
  await button(page, 'Test it on the map').click()

  await towns(page, 'ADC')
  await expect(page.getByText(/Lower than 9, so its lock\s+breaks/)).toBeVisible()
  await check(page, 'Measure, a broken lock')
  await button(page, 'Unlock everything').click()
  await towns(page, 'ACFDBEG')
  await check(page, 'Measure, clean')
  await button(page, 'Find the rule').click()

  await page.getByLabel('Which town to lock').selectOption('cheapest-road')
  await page.getByLabel('What a lower offer does').selectOption('lower')
  await button(page, /Test it on/).click()
  await expect(page.getByText(/then failed on this one/)).toBeVisible()
  await check(page, 'Discover, wrong rule')
  await page.getByLabel('Which town to lock').selectOption('lowest-tag')
  await button(page, /Test it on/).click()
  await expect(page.getByText("Dijkstra's algorithm", { exact: true })).toBeVisible()
  await check(page, 'Discover, found')

  await button(page, 'See why it works').click()
  await check(page, 'Explain, start')
  for (const next of ['Look at the other ways in', 'Drive a little further', 'Join the links']) await button(page, next).click()
  await button(page, 'One step on').click()
  await check(page, 'Explain, steps')
  await button(page, 'Break the rule').click()
  await page.getByRole('slider').fill('-4')
  await expect(page.getByText(/It locked B at 2 first/)).toBeVisible()
  await check(page, 'Explain, a road that pays')
  await button(page, 'Put it to use').click()

  await check(page, 'Job 1')
  await solve(page, 'Check my answer')
  await button(page, 'Next job').click()
  while (!(await button(page, 'Next job').count())) {
    const labels = await button(page, /^Lock \w\./).evaluateAll((all) => all.map((one) => one.getAttribute('aria-label')!))
    const tag = (label: string) => Number(/tag (\d+)/.exec(label)![1])
    const [lowest] = labels.sort((a, b) => tag(a) - tag(b))
    await town(page, /Lock (\w)/.exec(lowest!)![1]!)
  }
  await check(page, 'Job 2, done')
  await button(page, 'Next job').click()
  await check(page, 'Job 3')
  await solve(page, 'Send the van')
  await button(page, 'Finish the lesson').click()
  await check(page, 'Solved')

  await button(page, 'Write the method down').click()
  await check(page, 'Write the method, empty')
  const add = (name: RegExp) => page.getByRole('group', { name: 'Steps' }).getByRole('button', { name }).press('Enter')
  for (const step of [/lowest tag/, /^Lock it/, /only the toll/]) await add(step)
  await check(page, 'Write the method, wrong')
  await button(page, /Take out step 3/).press('Enter')
  await add(/plus the toll/)
  await button(page, 'See its name').click()
  await expect(page.getByRole('heading', { name: "You found Dijkstra's algorithm" })).toBeFocused()
  await expect(page.getByRole('link', { name: 'Go to puzzle 7' })).toBeVisible()
  await check(page, 'Method found')
})

test('the free lab edits the map, and says when the method fails', async ({ page }) => {
  await page.goto('/#/dijkstra/lab')
  await button(page, 'Add a town').click()
  await button(page, 'Build E–H').press('Enter')
  await check(page, 'Free lab')
  await button(page, 'A road that pays').click()
  await page.getByRole('slider', { name: 'Towns locked' }).press('End')
  await expect(page.getByText('The method is wrong at D.')).toBeVisible()
  await check(page, 'Free lab, a road that pays')
  await button(page, 'First map').click()
  await page.getByRole('slider', { name: 'Toll on A–B' }).fill('-2')
  await expect(page.getByText('This map has no cheapest route.')).toBeVisible()
  await check(page, 'Free lab, a loop that pays')
})

test('the Truth Map tests rules by keyboard', async ({ page }) => {
  await page.goto('/#/dijkstra/truth-map')
  await expect(page.getByText('50.0%')).toBeVisible()
  await check(page, 'Truth Map')
  await page.getByText('Locking the lowest tag first').click()
  await expect(page.getByText('100%')).toBeVisible()
  await press(page.getByRole('switch'), 'Space')
  await page.getByRole('slider', { name: 'Direct road' }).fill('2')
  await page.getByRole('slider', { name: 'Two-road detour' }).fill('1')
  await expect(page.getByText('✗ Rule fails')).toBeVisible()
  await check(page, 'Truth Map, a road that pays')
})
