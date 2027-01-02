import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it } from 'vitest'
import { App } from '../../App'
import { saveFinished } from '../../utils/progress'
import { button, slider, visit } from '../../tests/controls'

const note = (text: RegExp) => expect(document.body).toHaveTextContent(text)
const set = (name: RegExp, value: number) => fireEvent.change(slider(name), { target: { value: String(value) } })
const open = async (skips = 0) => {
  const user = userEvent.setup()
  render(<App />)
  visit('#/newton-raphson')
  for (let i = 0; i < skips; i += 1) await user.click(button(/skip this step/i))
  return user
}

beforeEach(() => localStorage.clear())

describe('the √2 lesson', () => {
  it('opens with four lines and never names the method', async () => {
    const user = await open()
    expect(screen.queryByRole('button', { name: 'Follow the line' })).not.toBeInTheDocument()
    await user.click(screen.getByRole('radio', { name: 'About 5' }))
    for (let i = 0; i < 4; i += 1) await user.click(button(/follow the line/i))
    note(/Eleven\./)
    expect(button(/choose your own start/i)).toBeEnabled()
    expect(document.body.textContent).not.toMatch(/newton|raphson/i)
  })

  it('explains a level start', async () => {
    const user = await open(1)
    set(/start/i, 0)
    await user.click(button(/follow the line/i))
    note(/Level\. The slope is 0 here/)
  })

  it('compares the prediction with the line', async () => {
    const user = await open(2)
    set(/lands at/i, 1)
    await user.click(screen.getByRole('radio', { name: 'In the same place' }))
    await user.click(button(/save my predictions/i))
    await user.click(button(/follow the lines/i))
    await user.click(button(/follow the line$/i))
    note(/You predicted 1\. It lands at 2/)
    await user.click(button(/curve 2/i))
    await user.click(button(/follow the line$/i))
    note(/You said in the same place\. It lands at 1\.4/)
  })

  it('breaks a formula that only knows one curve, then accepts the right one', async () => {
    const user = await open(4)
    await user.click(button(/try x\/2 \+ 1\/x/i))
    await user.click(button(/test it on/i))
    note(/It got 7 lines right, then this one broke it/)
    note(/On x² − 3, from 1, the height is −2 and the slope is 2\. Yours says 1\.5\. The line lands at 2/)
    fireEvent.change(screen.getByRole('textbox'), { target: { value: 'x - f/s' } })
    await user.click(button(/test it on/i))
    note(/x - f\/s is right for all \d+ lines/)
    note(/Agreement, not yet a proof/)
  })

  it('tests each claim about where to start', async () => {
    const user = await open(5)
    for (const step of [/use the slope/i, /work out the step/i, /watch the digits/i, /find where it fails/i]) await user.click(button(step))
    const choose = async (claim: string) => {
      fireEvent.change(screen.getByRole('combobox'), { target: { value: claim } })
      await user.click(button(/test it on/i))
    }
    await choose('any')
    note(/Broken by a level spot/)
    await choose('sloped')
    note(/the lines go 0, 1, 0, 1, for ever/)
    await choose('close')
    note(/No test start broke it/)
    await user.click(button(/stands up/i))
    note(/Lost, however close you start/)
  })
})

describe('the other pages', () => {
  it('runs the lab to the end of a loop, and shows the formula only once found', async () => {
    const user = userEvent.setup()
    const { unmount } = render(<App />)
    visit('#/newton-raphson/lab')
    set(/^start/i, 0)
    await user.click(button(/follow them all/i))
    note(/It repeats 0, 1 for ever/)
    expect(screen.queryByRole('img', { name: /Next x equals/ })).not.toBeInTheDocument()
    await user.click(screen.getByRole('radio', { name: '∛x' }))
    set(/^start/i, 0.5)
    await user.click(button(/follow them all/i))
    note(/running away/i)
    await user.click(screen.getByRole('radio', { name: 'arctan x' }))
    set(/^start/i, 1.5)
    await user.click(button(/follow them all/i))
    expect(screen.getByRole('list', { name: 'Every guess' })).toHaveTextContent('−1,575')
    await user.click(button(/surprise me/i))
    unmount()
    saveFinished('newton-raphson')
    render(<App />)
    expect(screen.getByRole('img', { name: /Next x equals/ })).toBeInTheDocument()
  })

  it('opens the Truth Map on the loop, and loses everything when the curve stands up', async () => {
    const user = userEvent.setup()
    render(<App />)
    visit('#/newton-raphson/truth-map')
    const point = () => screen.getByRole('status', { name: 'Selected point' })
    expect(point()).toHaveTextContent(/Claim fails.*repeats 0, 1 for ever/)
    set(/^start/i, -2)
    expect(point()).toHaveTextContent(/Claim holds.*reaches −1\.769/)
    await user.click(screen.getByRole('switch'))
    expect(document.body).toHaveTextContent('Holds at 0 of 11,552 tested points')
  })
})
