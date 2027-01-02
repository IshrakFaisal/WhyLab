import AxeBuilder from '@axe-core/playwright'
import { expect, type Locator, type Page, test } from '@playwright/test'

/** Opens an address before each test, and fails the test on any error or outside request. */
export function startAt(address: string) {
  let problems: string[]
  test.beforeEach(async ({ page, baseURL }) => {
    problems = []
    page.on('pageerror', (error) => problems.push(error.message))
    page.on('console', (message) => message.type() === 'error' && problems.push(message.text()))
    page.on('request', (request) => {
      if (!request.url().startsWith(baseURL!) && !/^(data|blob):/.test(request.url())) problems.push(`left the site: ${request.url()}`)
    })
    await page.goto(address)
  })
  test.afterEach(() => expect(problems).toEqual([]))
}

export const button = (page: Page, name: string | RegExp) => page.getByRole('button', { name })
export const skip = async (page: Page, times: number) => {
  for (let i = 0; i < times; i += 1) await button(page, 'Skip this step').click()
}
export const press = async (target: Locator, ...keys: string[]) => {
  for (const key of keys) await target.press(key)
}

/** No sideways scrolling, and no accessibility problems axe can detect. */
export async function check(page: Page, where: string) {
  // Wait for entrances to end, so colours are measured at full strength. A page that has just been
  // opened may not have begun its entrance yet, so it has to stay still for a moment.
  await page.evaluate(async () => {
    const entering = () =>
      document.getAnimations().some((a) => a.playState === 'running' && a.effect?.getTiming().iterations !== Infinity)
    for (let still = 0; still < 10; ) {
      await new Promise(requestAnimationFrame)
      still = entering() ? 0 : still + 1
    }
  })
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
  expect(overflow, `${where}: sideways scrolling`).toBeLessThanOrEqual(0)
  // From the top, because axe measures a control partly scrolled under the header as too small.
  await page.evaluate(() => window.scrollTo(0, 0))
  const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze()
  expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(' | ')}`), where).toEqual([])
}

/**
 * Where a control sits once it has stopped gliding. Counts drawn frames and not milliseconds: on a busy
 * machine no frame may be drawn for a while, and a control that is still gliding would look at rest.
 */
export async function restingBox(target: Locator) {
  await target.evaluate(async (element) => {
    let last = ''
    for (let still = 0; still < 15; ) {
      await new Promise(requestAnimationFrame)
      const { x, y } = element.getBoundingClientRect()
      const now = `${x} ${y}`
      still = now === last ? still + 1 : 0
      last = now
    }
  })
  return (await target.boundingBox())!
}

/** From the solved puzzle to the law's name: a wrong law first, then the right one, by keyboard. */
export async function nameTheLaw(page: Page, { wrong, swap, law, next }: { wrong: string[]; swap: [out: string, into: string]; law: string; next: string }) {
  await button(page, /^Write the (law|method) down$/).click()
  await check(page, 'Write the law, empty')
  const place = (name: string) => page.getByRole('group', { name: 'Pieces' }).getByRole('button', { name, exact: true }).press('Enter')
  for (const name of wrong) await place(name)
  await expect(page.getByText('Not yet.')).toBeVisible()
  await check(page, 'Write the law, wrong')
  await button(page, `Take out ${swap[0]}`).last().press('Enter')
  await place(swap[1])
  await expect(page.getByText('That’s it.')).toBeVisible()
  await button(page, 'See its name').click()
  await expect(page.getByRole('heading', { name: `You found ${law}` })).toBeFocused()
  await expect(page.getByRole('link', { name: next })).toBeVisible()
  await check(page, 'Law found')
}
