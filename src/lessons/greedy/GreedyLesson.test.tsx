import { fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { App } from '../../App'
import { WriteChange } from '../../components/ending/WriteChange'
import { firstWaste } from '../../engine/change/change'
import { button, slider, visit } from '../../tests/controls'
import { saveFinished } from '../../utils/progress'

const note = (text: RegExp) => expect(document.body).toHaveTextContent(text)
const set = (name: RegExp, value: number) => fireEvent.change(slider(name), { target: { value: String(value) } })
const open = async (skips = 0) => {
  const user = userEvent.setup()
  render(<App />)
  visit('#/greedy')
  for (let i = 0; i < skips; i += 1) await user.click(button(/skip this step/i))
  return user
}

beforeEach(() => localStorage.clear())

describe('the coin lesson', () => {
  it('opens with the machine’s three coins and never names the method', async () => {
    const user = await open()
    expect(screen.getByRole('img', { name: 'The machine: 4 + 1 + 1. 3 coins' })).toBeInTheDocument()
    await user.click(screen.getByRole('radio', { name: /big coins always/i }))
    expect(button(/pay it yourself/i)).toBeEnabled()
    expect(document.body.textContent).not.toMatch(/greedy/i)
  })

  it('lets the student beat the machine by keyboard', async () => {
    await open(1)
    for (let i = 0; i < 2; i += 1) fireEvent.keyDown(button(/pay a 3/i), { key: 'Enter' })
    note(/You beat it\. 3 \+ 3 is 2 coins\. The machine needs 3/)
    expect(screen.queryByRole('button', { name: /pay a/i })).not.toBeInTheDocument()
    fireEvent.click(button(/empty the tray/i))
    for (let i = 0; i < 6; i += 1) fireEvent.click(button(/pay a 1/i))
    note(/You used 6 coins, and the machine only 3/)
  })

  it('compares the prediction with the machines', async () => {
    const user = await open(2)
    await user.click(screen.getByRole('radio', { name: 'A: 9, 4, 1' }))
    await user.click(button(/try all three/i))
    set(/amount to pay/i, 12)
    expect(screen.getByRole('img', { name: 'Biggest first: 9 + 1 + 1 + 1. 4 coins' })).toBeInTheDocument()
    for (const name of ['B', 'C']) {
      await user.click(screen.getByRole('radio', { name }))
      await user.click(button(/try all 24/i))
    }
    note(/You trusted A, but only C came through/)
  })

  it('breaks two tempting rules before the right one', async () => {
    const user = await open(4)
    const test = async (coin: string, scope: string) => {
      fireEvent.change(screen.getByLabelText('Which coin to pay first'), { target: { value: coin } })
      fireEvent.change(screen.getByLabelText('When the rule holds'), { target: { value: scope } })
      await user.click(button(/test it on/i))
    }
    await test('largest', 'any')
    note(/With coins of 1, 3, 4, your rule pays 6 as 4 \+ 1 \+ 1\. That is 3 coins\. But 3 \+ 3 does it with 2/)
    await test('largest', 'double')
    note(/With coins of 1, 4, 9, your rule pays 12 as 9 \+ 1 \+ 1 \+ 1\. That is 4 coins\. But 4 \+ 4 \+ 4 does it with 3/)
    await test('smallest', 'nested')
    note(/But a single 2 does it with 1/)
    await test('largest', 'nested')
    note(/This is the greedy algorithm/)
    note(/Agreement, not yet a proof/)
  })

  it('trades small coins up, and builds the best answer from smaller ones', async () => {
    const user = await open(5)
    while (screen.queryByRole('button', { name: /^swap/i })) await user.click(button(/^swap/i))
    note(/4 coins, and no swap left\. It is now 6 \+ 6 \+ 1 \+ 1/)
    for (const step of [/count what is left/i, /take the biggest/i, /find where it breaks/i, /see what to do instead/i]) await user.click(button(step))
    expect(screen.getByRole('row', { name: /^3 3, at best 1 coin 1 \+ 1 = 2/ })).toBeInTheDocument()
    expect(screen.getByRole('row', { name: /^4 2, at best 2 coins 1 \+ 2 = 3/ })).toBeInTheDocument()
  })
})

describe('the jobs and the ending', () => {
  it('asks for three jobs, and explains each wrong answer', async () => {
    await open(5)
    for (const step of [/count what is left/i, /take the biggest/i, /find where it breaks/i, /see what to do instead/i, /put it to use/i]) fireEvent.click(button(step))

    const payOnes = () => {
      const coins = () => [...document.querySelectorAll('[aria-label="Pay a 1"]')]
      while (coins().length) fireEvent.click(coins()[0]!)
    }
    payOnes()
    note(/Some small coins add up to a bigger one/)
    fireEvent.click(button(/empty the tray/i))
    const fitting = () => [...document.querySelectorAll('[aria-label^="Pay a "]')]
    while (fitting().length) fireEvent.click(fitting()[0]!)
    note(/Nothing beats that/)
    fireEvent.click(button(/next job/i))

    const check = (amount: number) => {
      set(/amount to pay/i, amount)
      fireEvent.click(button(/try this amount/i))
    }
    check(1)
    note(/No waste at 1\. One coin does it/)
    const coins = /coins of (\d+), (\d+) and (\d+)/.exec(document.body.textContent!)!.slice(1).map(Number)
    check(firstWaste(coins)!)
    note(/Caught\./)
    fireEvent.click(button(/next job/i))

    fireEvent.click(button(/mint it/i))
    note(/It wastes a coin on/)
    const middle = Number(/coins of 1 and (\d+)/.exec(document.body.textContent!)![1])
    set(/your new coin/i, 2 * middle)
    fireEvent.click(button(/mint it/i))
    note(/Safe for every amount/)
    fireEvent.click(button(/finish the lesson/i))
    note(/No: 6 takes 3, not 2/)
    expect(document.body.textContent).not.toMatch(/You doubted/)
    expect(document.body.textContent).not.toMatch(/greedy/i)

  })

  it('carries out the written method exactly as it stands', () => {
    const onDone = vi.fn()
    render(<WriteChange onDone={onDone} />)
    const steps = (...names: RegExp[]) => {
      for (const out of screen.queryAllByRole('button', { name: /take out step/i }).reverse()) fireEvent.click(out)
      for (const name of names) fireEvent.click(within(screen.getByRole('group', { name: 'Steps' })).getByRole('button', { name }))
    }
    steps(/^pay that coin/i, /largest/i, /what is left/i)
    note(/Step 1 has no coin to work with/)
    steps(/largest/i, /what is left/i, /full amount/i)
    note(/No coin ever leaves the machine/)
    steps(/largest/i, /^pay that coin/i, /full amount/i)
    note(/goes on for ever/)
    steps(/smallest/i, /^pay that coin/i, /what is left/i)
    note(/To pay 3, this pays 1 \+ 1 \+ 1\. That is 3 coins, where 1 would do/)
    steps(/largest/i, /^pay that coin/i, /what is left/i)
    fireEvent.click(button(/see its name/i))
    expect(onDone).toHaveBeenCalledOnce()
  })
})

describe('the other pages', () => {
  it('judges any set of coins in the lab', async () => {
    const user = userEvent.setup()
    const { unmount } = render(<App />)
    visit('#/greedy/lab')
    note(/These coins can waste one\. The first time is at 6/)
    await user.click(button(/remove the 4/i))
    await user.click(button(/add a 6/i))
    note(/These coins never waste one\. Each coin divides the next/)
    await user.click(button(/everyday coins/i))
    note(/They don’t all divide, but every amount that could fail was checked/)
    await user.click(button(/old british/i))
    expect(screen.getByRole('img', { name: 'Biggest first: 30 + 12 + 6. 3 coins' })).toBeInTheDocument()
    await user.click(button(/random coins/i))
    expect(document.body.textContent).not.toMatch(/greedy/i)
    unmount()
    saveFinished('greedy')
    render(<App />)
    note(/the greedy algorithm/)
  })

  it('opens the Truth Map on the counterexample', async () => {
    const user = userEvent.setup()
    render(<App />)
    visit('#/greedy/truth-map')
    note(/At coins of 1, 3, 4, paying 6/)
    note(/Rule fails/)
    note(/Yours: 4 \+ 1 \+ 1\. Best: 3 \+ 3/)
    await user.click(screen.getByRole('radio', { name: /start once with each coin/i }))
    note(/Rule holds/)
    await user.click(screen.getByRole('switch'))
    note(/At coins of 1, 3, 4, paying 6/)
  })
})
