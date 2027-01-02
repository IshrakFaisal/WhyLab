import { expect, test } from '@playwright/test'
import { check, startAt } from './support'

startAt('/')

test('the opening wire heats itself, answers to the keyboard and is easy to hit', async ({ page }) => {
  const heat = page.getByRole('switch', { name: 'Heat the wire' })
  await expect(heat).toBeChecked()
  await check(page, 'Home')
  await heat.press('Enter')
  await expect(heat).not.toBeChecked()

  const box = (await heat.boundingBox())!
  expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(44)
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2)
  await expect(heat).toBeChecked()
  await check(page, 'Home, hot')

  await page.getByRole('link', { name: 'Start with puzzle 1' }).click()
  await expect(page.getByRole('heading', { name: 'One battery, two coils' })).toBeVisible()
})
