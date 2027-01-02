import { expect, type Page, test } from '@playwright/test'
import { button, check, press, skip, startAt } from './support'

startAt('/')

const pay = async (page: Page, ...coins: number[]) => {
  for (const coin of coins) await button(page, `Pay a ${coin}`).press('Enter')
}
const amount = (page: Page, value: number) => page.getByRole('slider', { name: 'Amount to pay' }).fill(String(value))

test('a student can go from three coins to the rule and its proof', async ({ page }) => {
  test.slow()
  await page.getByRole('link', { name: /Biggest coin first/ }).click()
  await check(page, 'Wonder')
  await page.getByText('Yes. Big coins always save coins').click()
  await button(page, 'Pay it yourself').click()
  await pay(page, 3)
  await check(page, 'Explore, halfway')
  await pay(page, 3)
  await expect(page.getByText('You beat it.')).toBeVisible()
  await amount(page, 10)
  await pay(page, 4, 3, 3)
  await check(page, 'Explore')
  await button(page, 'Make a prediction').click()
  await page.getByText('A: 9, 4, 1').click()
  await check(page, 'Predict')
  await button(page, 'Try all three').click()

  await amount(page, 12)
  await check(page, 'Measure, a wasted coin')
  for (const machine of ['B', 'C']) {
    await page.getByRole('region', { name: 'Notebook' }).getByText(machine, { exact: true }).click()
    await button(page, 'Try all 24 amounts').click()
  }
  await expect(page.getByText(/You trusted A, but only C came through/)).toBeVisible()
  await check(page, 'Measure')
  await button(page, 'Find the rule').click()

  await page.getByLabel('Which coin to pay first').selectOption('largest')
  await page.getByLabel('When the rule holds').selectOption('double')
  await button(page, /Test it on/).click()
  await expect(page.getByText(/then failed on this one/)).toBeVisible()
  await check(page, 'Discover, wrong rule')
  await page.getByLabel('When the rule holds').selectOption('nested')
  await button(page, /Test it on/).click()
  await expect(page.getByText('the greedy algorithm', { exact: true })).toBeVisible()
  await check(page, 'Discover, found')

  await button(page, 'See why it works').click()
  while (await button(page, /^Swap/).count()) await button(page, /^Swap/).click()
  await check(page, 'Explain, swaps')
  for (const next of ['Count what is left', 'Take the biggest', 'Find where it breaks', 'See what to do instead']) {
    await button(page, next).click()
    await check(page, `Explain, ${next}`)
  }
  await expect(button(page, 'Put it to use')).toBeVisible()
})

test('a student can do the three jobs and write the method down', async ({ page }) => {
  test.slow()
  await page.goto('/#/greedy')
  await skip(page, 5)
  for (const next of ['Count what is left', 'Take the biggest', 'Find where it breaks', 'See what to do instead', 'Put it to use']) await button(page, next).click()
  while (!(await button(page, 'Next job').count())) await button(page, /^Pay a /).first().press('Enter')
  await check(page, 'Job 1, done')
  await button(page, 'Next job').click()
  for (let value = 1; value <= 30 && !(await button(page, 'Next job').count()); value += 1) {
    await amount(page, value)
    await button(page, 'Try this amount').click()
  }
  await check(page, 'Job 2, done')
  await button(page, 'Next job').click()
  await button(page, 'Mint it').click()
  await expect(page.getByText(/It wastes a coin on/)).toBeVisible()
  await check(page, 'Job 3, wrong')
  const [, middle] = /coins of 1 and (\d+)/.exec(await page.getByRole('region', { name: 'Notebook' }).innerText())!
  await page.getByRole('slider', { name: 'Your new coin' }).fill(String(2 * Number(middle)))
  await button(page, 'Mint it').click()
  await button(page, 'Finish the lesson').click()
  await check(page, 'Solved')

  await button(page, 'Write the method down').click()
  await check(page, 'Write the method, empty')
  const add = (name: RegExp) => page.getByRole('group', { name: 'Steps' }).getByRole('button', { name }).press('Enter')
  for (const step of [/largest coin/, /^Pay that coin/, /full amount/]) await add(step)
  await expect(page.getByText(/goes on for ever/)).toBeVisible()
  await check(page, 'Write the method, wrong')
  await button(page, /Take out step 3/).press('Enter')
  await add(/what is left/)
  await button(page, 'See its name').click()
  await expect(page.getByRole('heading', { name: 'You found the greedy algorithm' })).toBeFocused()
  await expect(page.getByRole('link', { name: 'Go to puzzle 1' })).toBeVisible()
  await page.getByText('Old British', { exact: true }).click()
  await amount(page, 48)
  await expect(page.getByText('48: 3 coins, where 2 would do')).toBeVisible()
  await check(page, 'Method found')
})

test('the free lab judges any set of coins', async ({ page }) => {
  await page.goto('/#/greedy/lab')
  await expect(page.getByText(/The first time is at 6/)).toBeVisible()
  await check(page, 'Free lab, coins that fail')
  await button(page, 'Remove the 4').press('Enter')
  await button(page, 'Add a 6').press('Enter')
  await expect(page.getByText('These coins never waste one.')).toBeVisible()
  await check(page, 'Free lab, coins that divide')
  await button(page, 'Old British pence').click()
  await check(page, 'Free lab, six coins')
})

test('the Truth Map tests rules by keyboard', async ({ page }) => {
  await page.goto('/#/greedy/truth-map')
  await expect(page.getByText('✗ Rule fails')).toBeVisible()
  await expect(page.getByText('96.5%')).toBeVisible()
  await check(page, 'Truth Map')
  await page.getByRole('slider', { name: 'Coin C, for the whole map' }).fill('12')
  await expect(page.getByText('85.3%')).toBeVisible()
  await press(page.getByRole('switch'), 'Space')
  await expect(page.getByText('77.0%')).toBeVisible()
  await page.getByTestId('map-surface').click({ position: { x: 20, y: 20 } })
  await check(page, 'Truth Map, changed')
})
