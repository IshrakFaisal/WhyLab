import { act, fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { App } from '../../App'
import { button, slider } from '../../tests/controls'
import { saveFinished } from '../../utils/progress'

const set = (name: RegExp, value: number) => fireEvent.change(slider(name), { target: { value: String(value) } })
const click = (name: RegExp) => userEvent.click(button(name))
const cart = (n: 1 | 2) => screen.getByRole('img', { name: new RegExp(`^Cart ${n}:`) })
const open = async (page = '', skips = 0) => {
  window.location.hash = `#/momentum${page}`
  render(<App />)
  for (let i = 0; i < skips; i += 1) await click(/skip this step/i)
}
/** With reduced motion, a crash shows its result at once. */
const reduceMotion = (reduce: boolean) =>
  vi.stubGlobal('matchMedia', (query: string) => ({ matches: reduce && query.includes('reduced-motion'), addEventListener: () => {}, removeEventListener: () => {} }))

beforeEach(() => {
  localStorage.clear()
  reduceMotion(true)
})
afterEach(() => vi.unstubAllGlobals())

describe('the crash lesson on the page', () => {
  it('opens with the puzzle, then shows putty and spring ending differently', async () => {
    await open()
    expect(document.body.textContent).not.toMatch(/momentum/i)
    await userEvent.click(screen.getByLabelText('Still 2 m/s'))
    expect(screen.getByText('1 m/s.')).toBeInTheDocument()
    expect(cart(1)).toHaveAccessibleName('Cart 1: 1 kilograms, moving right at 1 metres per second')
    await click(/crash with a spring/i)
    expect(screen.getByText('Cart 1 stops dead.')).toBeInTheDocument()
    expect(cart(1)).toHaveAccessibleName('Cart 1: 1 kilograms, standing still')
    expect(cart(2)).toHaveAccessibleName('Cart 2: 1 kilograms, moving right at 2 metres per second')
  })

  it('compares predictions with the track and logs each crash', async () => {
    await open('', 2)
    set(/speed of the pair/i, 1.5)
    await userEvent.click(screen.getByLabelText('They bounce apart'))
    await click(/save my predictions/i)
    await click(/test it on the track/i)
    await click(/launch the carts/i)
    expect(document.body).toHaveTextContent('You predicted 1.5 m/s. The pair rolls at 1 m/s')
    await click(/set up the second/i)
    await click(/launch the carts/i)
    expect(document.body).toHaveTextContent('You predicted they would bounce apart. They stop dead')
    expect(within(screen.getByRole('table')).getAllByRole('row')).toHaveLength(3)
  })

  it('breaks wrong totals with a crash, and names momentum only for the right one', async () => {
    await open('', 4)
    await click(/test it on 206 crashes/i)
    expect(document.body).toHaveTextContent('It survived 2 crashes, then this one changed it.')
    expect(document.body).toHaveTextContent('Your total goes from 3 to 4')
    await click(/try m1\*v1\^2/i)
    await click(/test it on/i)
    expect(document.body).toHaveTextContent('This crash changes it.')
    expect(document.body).toHaveTextContent('Your total goes from 4 to 2')
    fireEvent.change(screen.getByRole('textbox'), { target: { value: 'm1 + m2' } })
    await click(/test it on/i)
    expect(screen.getByText('True, but empty.')).toBeInTheDocument()
    fireEvent.change(screen.getByRole('textbox'), { target: { value: 'm1v1' } })
    expect(button(/test it on/i)).toBeDisabled()
    expect(document.body.textContent).not.toMatch(/momentum/i)
    fireEvent.change(screen.getByRole('textbox'), { target: { value: '(m1*v1 + m2*v2)/2' } })
    await click(/test it on/i)
    expect(screen.getByText('momentum')).toBeInTheDocument()
    expect(document.body).toHaveTextContent('is built from a simpler one that is kept too')
    expect(screen.getByText('Agreement, not yet a proof.')).toBeInTheDocument()
  })

  it('shows energy lost to the bumper and momentum passed to the ground', async () => {
    await open('', 5)
    for (const next of [/time the push/i, /add the two changes/i, /look at the energy/i]) await click(next)
    set(/bounciness/i, 0)
    expect(screen.getByRole('row', { name: 'Kinetic energy 4.5 J 1.5 J' })).toBeInTheDocument()
    expect(screen.getByRole('row', { name: 'Momentum 3 kg·m/s 3 kg·m/s' })).toBeInTheDocument()
    set(/bounciness/i, 1)
    expect(screen.getByText(/special case, called an elastic collision/i)).toBeInTheDocument()
    await click(/add friction/i)
    await click(/launch the carts/i)
    expect(screen.getByRole('row', { name: 'The ground 0 kg·m/s 1.962 kg·m/s' })).toBeInTheDocument()
    expect(screen.getByRole('row', { name: 'All three 3 kg·m/s 3 kg·m/s' })).toBeInTheDocument()
    expect(screen.getByText(/momentum is still conserved/i)).toBeInTheDocument()
    set(/friction/i, 0)
    await click(/launch the carts/i)
    expect(screen.getByText(/the carts keep it all/i)).toBeInTheDocument()
  })

  it('keeps the hidden mass hidden, then finishes all three jobs', async () => {
    await open('', 6)
    for (let job = 0; job < 3; job += 1) {
      if (job === 1) expect(cart(2)).toHaveAccessibleName(/^Cart 2: unknown mass/)
      for (let value = 0.5; !screen.queryByRole('button', { name: /next job|finish the lesson/i }); value += 0.5) {
        fireEvent.change(screen.getByRole('slider'), { target: { value: String(value) } })
        fireEvent.click(button(/check my answer|launch the carts/i))
      }
      await click(/next job|finish the lesson/i)
    }
    expect(screen.getByRole('heading', { name: /the mystery, solved/i })).toHaveFocus()
    expect(localStorage.getItem('whylab.momentum.finished')).not.toBeNull()
  })

  it('plays a crash through in real time when motion is allowed', async () => {
    reduceMotion(false)
    vi.useFakeTimers({ toFake: ['requestAnimationFrame', 'cancelAnimationFrame', 'performance'] })
    await act(async () => {
      window.location.hash = '#/momentum'
      render(<App />)
    })
    fireEvent.click(screen.getByLabelText('1 m/s'))
    act(() => void vi.advanceTimersByTime(600))
    expect(button(/running/i)).toBeDisabled()
    expect(cart(1)).toHaveAccessibleName(/moving right at 2 metres/)
    act(() => void vi.advanceTimersByTime(3500))
    expect(cart(1)).toHaveAccessibleName(/moving right at 1 metres/)
    expect(screen.getByText(/you called it/i)).toBeInTheDocument()
    vi.useRealTimers()
  })
})

describe('the free lab', () => {
  it('logs clean crashes and hides the totals until they are earned', async () => {
    await open('/lab')
    await click(/launch the carts/i)
    expect(document.body).toHaveTextContent('Cart 1 moves at 0.5 m/s and cart 2 at 2 m/s.')
    expect(document.body.textContent).not.toMatch(/momentum|kinetic/i)
    expect(screen.getByRole('table')).toBeInTheDocument()
    await click(/clear/i)
    set(/friction/i, 0.2)
    await click(/launch the carts/i)
    expect(screen.queryByRole('table')).not.toBeInTheDocument()
  })

  it('shows what the ground takes once the law is known', async () => {
    saveFinished('momentum')
    await open('/lab')
    await click(/surprise me/i)
    await click(/first crash/i)
    await click(/launch the carts/i)
    expect(screen.getByText('Kinetic energy went from 2 to 1 J.')).toBeInTheDocument()
    set(/friction/i, 0.1)
    await click(/launch the carts/i)
    expect(screen.getByText(/momentum went from 2 to 1\.019 kg·m\/s\. The ground took up the difference/)).toBeInTheDocument()
  })
})

describe('the Truth Map', () => {
  it('compares the total after a crash with the total before', async () => {
    await open('/truth-map')
    const point = screen.getByRole('status', { name: /selected point/i })
    expect(screen.getByRole('heading', { name: 'Where does your total survive?' })).toBeInTheDocument()
    expect(point).toHaveTextContent('At bounciness 0, cart 2 with 1 times the mass')
    expect(point).toHaveTextContent(/fails.*Total after1 Total before2/)
    set(/bounciness/i, 1)
    expect(point).toHaveTextContent(/holds/)
    fireEvent.change(screen.getByRole('textbox'), { target: { value: 'm1 + m2' } })
    expect(screen.getByText(/says nothing/)).toBeInTheDocument()
    fireEvent.change(screen.getByRole('textbox'), { target: { value: 'm1 +' } })
    expect(point).toHaveTextContent('fix your formula')
    expect(point).not.toHaveTextContent('NaN')
  })
})
