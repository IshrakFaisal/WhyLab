import AxeBuilder from '@axe-core/playwright'
import { expect, type Page, test } from '@playwright/test'

const map = (page: Page) => page.getByRole('img', { name: /truth map/i })
const result = (page: Page) => page.getByRole('status', { name: 'Selected point' })

let problems: string[]

test.beforeEach(async ({ page }) => {
  problems = []
  page.on('pageerror', (error) => problems.push(error.message))
  page.on('console', (message) => {
    if (message.type() === 'error') problems.push(message.text())
  })
  await page.goto('/#/ohms-law/truth-map')
})

test.afterEach(() => expect(problems).toEqual([]))

test('fits the screen without sideways scrolling in every state', async ({ page }) => {
  const input = page.getByLabel(/your formula/i)
  for (const formula of ['10*I', '', 'sin(I)', '(R-10)^0.5', '10^200*I', `I*R${'+0'.repeat(90)}`]) {
    await input.fill(formula)
    const { content, screen } = await page.evaluate(() => ({
      content: document.documentElement.scrollWidth,
      screen: document.documentElement.clientWidth,
    }))
    expect(content, `formula "${formula}"`).toBeLessThanOrEqual(screen)
  }
})

test('keeps every control on screen and large enough to touch', async ({ page }) => {
  const width = page.viewportSize()?.width ?? 0
  for (const control of [
    page.getByLabel(/your formula/i),
    page.getByRole('slider', { name: /resistance/i }),
    page.getByRole('slider', { name: /current/i }),
    page.getByText('Let the resistor heat up'),
    map(page),
  ]) {
    const box = await control.boundingBox()
    expect(box).not.toBeNull()
    expect(box!.x).toBeGreaterThanOrEqual(0)
    expect(box!.x + box!.width).toBeLessThanOrEqual(width)
    expect(box!.height).toBeGreaterThanOrEqual(44)
  }
})

test('shows the result and a slider together, so changes are visible while dragging', async ({ page }) => {
  await page.setViewportSize({ width: page.viewportSize()!.width, height: 667 }) // a short phone or laptop window
  await page.getByRole('slider', { name: /current/i }).scrollIntoViewIfNeeded()
  await expect(page.getByRole('slider', { name: /current/i })).toBeInViewport({ ratio: 1 })
  await expect(result(page)).toBeInViewport({ ratio: 1 })
})

test('does not move the page while the selected point changes', async ({ page }) => {
  const slider = page.getByRole('slider', { name: /resistance/i })
  const positions = new Set<string>()
  for (const resistance of ['1', '9.5', '10', '13.7', '20']) {
    await slider.fill(resistance)
    const [sliderBox, mapBox] = [await slider.boundingBox(), await map(page).boundingBox()]
    positions.add(`${sliderBox!.y},${mapBox!.y}`)
  }
  expect(positions.size).toBe(1)
})

test('works from start to finish by keyboard alone', async ({ page }) => {
  await page.keyboard.press('Tab')
  await expect(page.getByRole('button', { name: 'Skip to content' })).toBeInViewport()
  await page.keyboard.press('Enter')
  await page.keyboard.press('Tab')
  await expect(page.getByLabel(/your formula/i)).toBeFocused()
  await page.keyboard.press('ControlOrMeta+A')
  await page.keyboard.type('I*R')
  await expect(map(page)).toHaveAccessibleName(/11,200 of 11,200/)

  await page.keyboard.press('Tab')
  await expect(page.getByRole('slider', { name: /resistance/i })).toBeFocused()
  await page.keyboard.press('ArrowRight')
  await expect(result(page)).toContainText('10.1 Ω')
  await page.keyboard.press('End')
  await expect(result(page)).toContainText('20 Ω')

  await page.keyboard.press('Tab')
  await expect(page.getByRole('slider', { name: /current/i })).toBeFocused()
  await page.keyboard.press('End')
  await expect(result(page)).toContainText('100 V')
  await expect(result(page)).toContainText('holds')

  await page.keyboard.press('Tab')
  await expect(page.getByRole('switch', { name: /heat up/i })).toBeFocused()
  await page.keyboard.press('Space')
  await expect(map(page)).toHaveAccessibleName(/4,058 of 11,200/)
  await expect(result(page)).toContainText('200 V')
  await expect(result(page)).toContainText('fails')
})

test('shows a visible focus outline', async ({ page }) => {
  for (let stop = 0; stop < 4; stop += 1) {
    await page.keyboard.press('Tab')
    const outline = await page.evaluate(() => getComputedStyle(document.activeElement!).outlineWidth)
    expect(outline).toBe('3px')
  }
})

test('clicking the map moves the sliders and the marker', async ({ page }) => {
  const surface = page.getByTestId('map-surface')
  await surface.scrollIntoViewIfNeeded()
  const box = (await surface.boundingBox())!
  // A quarter across and a quarter down: 5.75 Ω and 3.775 A.
  await surface.click({ position: { x: box.width / 4, y: box.height / 4 } })
  const resistance = Number(await page.getByRole('slider', { name: /resistance/i }).inputValue())
  const current = Number(await page.getByRole('slider', { name: /current/i }).inputValue())
  expect(Math.abs(resistance - 5.75)).toBeLessThan(0.15)
  expect(Math.abs(current - 3.775)).toBeLessThan(0.1)

  const marker = (await page.getByTestId('map-marker').boundingBox())!
  expect(Math.abs(marker.x + marker.width / 2 - (box.x + box.width / 4))).toBeLessThan(4)
  expect(Math.abs(marker.y + marker.height / 2 - (box.y + box.height / 4))).toBeLessThan(4)
})

test('draws the map the right way up', async ({ page }) => {
  // With heating, I*R holds at low current (bottom) and fails at high current (top).
  await page.getByLabel(/your formula/i).fill('I*R')
  await page.getByRole('switch', { name: /heat up/i }).check()
  await expect(map(page)).toHaveAccessibleName(/4,058/)
  const colours = await map(page).evaluate((element) => {
    const canvas = element as HTMLCanvasElement
    const blueShare = (top: number) => {
      const { data } = canvas.getContext('2d')!.getImageData(0, top, canvas.width, 8)
      let blue = 0
      for (let i = 0; i < data.length; i += 4) if (data[i] === 42 && data[i + 1] === 120 && data[i + 2] === 214) blue += 1
      return blue / (data.length / 4)
    }
    return { top: blueShare(0), bottom: blueShare(canvas.height - 8) }
  })
  expect(colours.bottom).toBe(1)
  // Only the first column (1.06 Ω at 4.97 A, 4.96% error) is still within tolerance up there.
  expect(colours.top).toBeCloseTo(1 / 160, 5)
})

test('has no detectable accessibility problems', async ({ page }) => {
  for (const formula of ['10*I', 'sin(I)', '(R-10)^0.5']) {
    await page.getByLabel(/your formula/i).fill(formula)
    const { violations } = await new AxeBuilder({ page }).analyze()
    expect(violations.map((v) => `${formula}: ${v.id} ${v.nodes.map((n) => n.target).join(', ')}`)).toEqual([])
  }
})

test('loads nothing from other websites', async ({ page }) => {
  const hosts = await page.evaluate(() => performance.getEntriesByType('resource').map((r) => new URL(r.name).host))
  expect(new Set(hosts)).toEqual(new Set(['127.0.0.1:4187']))
})
