import { expect, type Page, test } from '@playwright/test'
import { button, check, startAt } from './support'

startAt('/')

const slide = async (page: Page, name: string | RegExp, value: number) => page.getByRole('slider', { name }).fill(String(value))

interface Journey {
  id: string
  puzzle: string
  way: string
  guess: string
  /** Settings that meet the exploring goals, in order. */
  moves: [name: RegExp, value: number][]
  result: RegExp
  answers: [number, number]
  wrong: RegExp
  fails: string
  right: RegExp
  law: string
}

const JOURNEYS: Journey[] = [
  {
    id: 'ohms-law', puzzle: 'One battery, two coils', way: 'A tank and a thin tube', guess: 'It is twice as long',
    moves: [[/Water height/, 60], [/Tube length/, 15], [/Tube length/, 60], [/Water height/, 30], [/Tube length/, 30]],
    result: /Flow/, answers: [2, 0.4],
    wrong: /Every extra 10 cm/, fails: 'this rule gives 0 mL/min, but the result is 0.333 mL/min', right: /height divided by the tube/, law: 'Ohm’s law',
  },
  {
    id: 'kcl', puzzle: 'A second coil joins in', way: 'Two round trips, one shared wire', guess: '4 A',
    moves: [[/Right trip/, 2], [/Right trip/, 3], [/Right trip/, -1]],
    result: /Middle wire/, answers: [1.5, 5],
    wrong: /sum of their sizes/, fails: 'this rule gives 2 A, but the result is 0 A', right: /What flows into a junction/, law: 'Kirchhoff’s current law',
  },
  {
    id: 'kvl', puzzle: 'The dead circuit', way: 'Three cups of water', guess: 'Cup 1, which the current reaches first',
    moves: [[/cup 2/, 3], [/cup 3/, 3], [/Battery/, 8], [/cup 1/, 6]],
    result: /Heat in cup 3/, answers: [300, 90],
    wrong: /shared equally/, fails: 'this rule gives 60 J, but the result is 90 J', right: /collect exactly what/, law: 'Kirchhoff’s voltage law',
  },
  {
    id: 'thevenin', puzzle: 'Two sealed boxes', way: 'The balance beam', guess: 'Only until something is added',
    moves: [[/weight: mark/, 12], [/Add to both/, 12]],
    result: /Balance mark/, answers: [6, 4],
    wrong: /middle of the beam/, fails: 'With nothing added, this rule gives 9, but the result is 12', right: /own balance point/, law: 'Thevenin’s theorem',
  },
  {
    id: 'norton', puzzle: 'A wire across the box', way: 'Two drawings, added together', guess: '3 A',
    moves: [[/held at/, 12], [/held at/, 15], [/Battery inside/, 12]],
    result: /Current out/, answers: [1.5, 1],
    wrong: /never changes/, fails: 'this rule gives 3 A, but the result is 2 A', right: /less 1 A for every 4 V/, law: 'Norton’s theorem',
  },
  {
    id: 'dijkstra', puzzle: 'Twenty-one routes', way: 'A net of strings', guess: '30 cm',
    moves: [[/Hand height/, 35], [/Hand height/, 80], [/String A–C/, 30]],
    result: /D below/, answers: [30, 35],
    wrong: /whichever string from A/, fails: 'this rule gives 30 cm, but the result is 25 cm', right: /as the shortest chain/, law: 'Dijkstra’s algorithm',
  },
  {
    id: 'momentum', puzzle: 'Two ways to crash', way: 'Two skaters push off', guess: '2 m/s, twice as fast',
    moves: [[/Skater B mass/, 70], [/Skater B mass/, 80], [/Skater A mass/, 80], [/Skater B mass/, 40], [/Skater A speed/, 2]],
    result: /Skater B speed/, answers: [1.5, 2.4],
    wrong: /always leave at the same speed/, fails: 'this rule gives 1 m/s, but the result is 1.5 m/s', right: /Mass times speed is the same/, law: 'conservation of momentum',
  },
  {
    id: 'newton-raphson', puzzle: 'Hunting for √2', way: 'Squaring a field', guess: 'A little too big',
    moves: [[/One side/, 4], [/Area/, 36], [/One side/, 10], [/Area/, 12], [/One side/, 3.5]],
    result: /New side/, answers: [4, 3.5],
    wrong: /exactly the side of a square/, fails: 'but the result is 3.5', right: /halfway between/, law: 'the Newton–Raphson method',
  },
  {
    id: 'greedy', puzzle: 'Biggest coin first', way: 'Filling a bag with spice', guess: 'Heap A. It leaves the most room for the others',
    moves: [[/C, per kg/, 9], [/Bag holds/, 5], [/C, per kg/, 6], [/A, per kg/, 1], [/B, per kg/, 1]],
    result: /Bag’s value/, answers: [26, 32],
    wrong: /worth the most in total/, fails: 'this rule gives 12, but the result is 18', right: /highest price per kg/, law: 'the greedy algorithm',
  },
]

for (const { id, puzzle, way, guess, moves, result, answers, wrong, fails, right, law } of JOURNEYS) {
  test(`${way} leads to ${law}`, async ({ page }) => {
    test.slow()
    await page.getByRole('link', { name: `Second way: ${way}` }).click()
    await expect(page.getByRole('link', { name: 'Second way', exact: true })).toHaveAttribute('aria-current', 'page')
    await check(page, 'Wonder')
    await page.getByRole('region', { name: 'Notebook' }).getByText(guess, { exact: true }).click()
    await check(page, 'Wonder, answered')
    await button(page, 'Try it yourself').click()

    for (const [name, value] of moves) await slide(page, name, value)
    await expect(page.getByText('(not done yet)')).toHaveCount(0)
    await check(page, 'Explore')
    await button(page, 'Make a prediction').click()

    await button(page, 'Check my prediction').click()
    await expect(page.getByText('Too low.')).toBeVisible()
    await check(page, 'Predict')
    await slide(page, result, answers[0])
    await button(page, 'Check my prediction').click()
    await button(page, 'Next prediction').click()
    await slide(page, result, answers[1])
    await button(page, 'Check my prediction').click()
    await expect(page.getByText('Right.', { exact: true })).toBeVisible()
    await button(page, 'Find the rule').click()

    await page.getByText(wrong).click()
    await expect(page.getByText(fails)).toBeVisible()
    await expect(page.getByText(law)).toHaveCount(0)
    await check(page, 'Discover, wrong rule')
    await page.getByText(right).click()
    await expect(page.getByText(law).first()).toBeVisible()
    await expect(page.getByRole('heading', { name: `You found ${law.replace('’', "'")}` })).toBeVisible()
    await expect(page.getByRole('link', { name: `Go to puzzle ${(JOURNEYS.findIndex((j) => j.id === id) + 1) % JOURNEYS.length + 1}` })).toBeVisible()
    await check(page, 'Discover, found')

    await page.getByRole('link', { name: `Open “${puzzle}”` }).click()
    await expect(page).toHaveURL(new RegExp(`#/${id}$`))
    await page.getByRole('link', { name: 'WhyLab' }).click()
    await expect(page.getByRole('link', { name: `Second way: ${way} ✓ done` })).toBeVisible()
    await check(page, 'Home, one found')
  })
}

test('the water holds still when paused, and needs no button when motion is reduced', async ({ page }) => {
  await page.goto('/#/ohms-law/second-way')
  const drop = page.getByRole('img', { name: /Inside the tube/ }).locator('circle').nth(30)
  const place = () => drop.getAttribute('transform')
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
