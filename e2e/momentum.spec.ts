import { expect, type Page, test } from '@playwright/test'
import { button, check, nameTheLaw, press, skip, startAt } from './support'

startAt('/')

const dial = (page: Page, name: string, value: number) => page.getByRole('slider', { name }).fill(String(value))
const launch = async (page: Page) => {
  await button(page, /Launch the carts|Run it again/).click()
  await expect(button(page, 'Run it again')).toBeEnabled()
}

/** Raises the answer half a step at a time until the job is solved. */
async function solve(page: Page) {
  for (let value = 1; value <= 4; value += 0.5) {
    await page.getByRole('slider').fill(String(value))
    await button(page, /Check my answer|Launch the carts/).click()
    await expect(button(page, 'Running…')).toHaveCount(0)
    if (await button(page, /Next job|Finish the lesson/).count()) return
  }
  throw new Error('no answer was accepted')
}

test('a student can go from two crashes to a total that never changes', async ({ page }) => {
  test.slow()
  await page.getByRole('link', { name: /Two ways to crash/ }).click()
  await check(page, 'Wonder')
  await page.getByText('Still 2 m/s').click()
  await button(page, 'Crash with a spring').click()
  await expect(page.getByText('Cart 1 stops dead.')).toBeVisible()
  await check(page, 'Wonder, answered')
  await button(page, 'Crash them yourself').click()

  await dial(page, 'Bounciness', 1)
  await launch(page)
  await dial(page, 'Mass 2', 4)
  await launch(page)
  await dial(page, 'Mass 2', 1)
  await dial(page, 'Mass 1', 4)
  await launch(page)
  await expect(page.getByText('(not done yet)')).toHaveCount(0)
  await check(page, 'Explore')
  await button(page, 'Make a prediction').click()

  await dial(page, 'Speed of the pair', 1.5)
  await page.getByText('They bounce apart').click()
  await check(page, 'Predict')
  await button(page, 'Save my predictions').click()
  await button(page, 'Test it on the track').click()
  await launch(page)
  await button(page, 'Set up the second').click()
  await launch(page)
  await dial(page, 'Bounciness', 0.8)
  await dial(page, 'Mass 2', 2.5)
  await launch(page)
  await check(page, 'Measure')
  await button(page, 'Find the pattern').click()

  await button(page, /Test it on/).click()
  await expect(page.getByText('It survived 2 crashes, then this one changed it.')).toBeVisible()
  await expect(button(page, 'Run it again')).toBeEnabled()
  await check(page, 'Discover, wrong total')
  await page.getByRole('textbox').fill('m1*v1 + m2*v2')
  await button(page, /Test it on/).click()
  await expect(page.getByText('No crash out of 206 changed it.')).toBeVisible()
  await check(page, 'Discover, found')

  await button(page, 'See why it works').click()
  await expect(page.getByRole('heading', { name: 'Why nothing goes missing' })).toBeFocused()
})

test('a student can go from the reason to the name of the law', async ({ page }) => {
  test.slow()
  await page.goto('/#/momentum')
  await skip(page, 5)
  await check(page, 'Explain, the push')
  for (const next of ['Time the push', 'Add the two changes', 'Look at the energy']) await button(page, next).click()
  await dial(page, 'Bounciness', 0)
  await check(page, 'Explain, energy')
  await button(page, 'Add friction').click()
  await launch(page)
  await expect(page.getByText(/momentum is still conserved/)).toBeVisible()
  await check(page, 'Explain, friction')
  await button(page, 'Put it to use').click()

  for (const next of ['Next job', 'Next job', 'Finish the lesson']) {
    await check(page, `Before ${next}`)
    await solve(page)
    await check(page, `Ready for ${next}`)
    await button(page, next).click()
  }
  await check(page, 'Solved')
  await nameTheLaw(page, {
    wrong: ['mass 1', 'times', 'velocity 1', 'plus', 'mass 2', 'plus', 'velocity 2'],
    swap: ['plus', 'times'],
    law: 'conservation of momentum',
    next: 'Go to puzzle 8',
  })
  await dial(page, 'Velocity 2', -2)
  await launch(page)
  await check(page, 'The track at the end')
})

test('the free lab runs any crash, with and without friction', async ({ page }) => {
  await page.goto('/#/momentum/lab')
  await dial(page, 'Mass 1', 4)
  await dial(page, 'Velocity 1', 3)
  await dial(page, 'Velocity 2', -3)
  await dial(page, 'Bounciness', 1)
  await press(button(page, 'Launch the carts'), 'Enter')
  await expect(page.getByText('6.6 m/s').first()).toBeVisible()
  await expect(page.getByRole('region', { name: 'Crash log' })).toBeVisible()
  await check(page, 'Free lab')
  await dial(page, 'Friction coefficient', 0.4)
  await launch(page)
  await expect(page.getByText(/0.5 s after the crash/)).toBeVisible()
  await check(page, 'Free lab, rough track')
})

test('the Truth Map shows where a total survives', async ({ page }) => {
  await page.goto('/#/momentum/truth-map')
  await expect(page.getByText('✗ Formula fails')).toBeVisible()
  await check(page, 'Truth Map, energy')
  await page.getByRole('textbox').fill('m1*v1 + m2*v2')
  await expect(page.getByText('100%')).toBeVisible()
  await press(page.getByRole('switch'), 'Space')
  await expect(page.getByText('100%')).toHaveCount(0)
  await check(page, 'Truth Map, rough track')
})
