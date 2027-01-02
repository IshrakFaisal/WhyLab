import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it } from 'vitest'
import { App } from '../../App'
import { button, pick, press, slider } from '../../tests/controls'

beforeEach(() => localStorage.clear())

describe('the sealed box lesson', () => {
  const reach = async (skips: number) => {
    const user = userEvent.setup()
    window.location.hash = '#/thevenin'
    render(<App />)
    for (let i = 0; i < skips; i += 1) await user.click(button(/skip this step/i))
    return user
  }
  const meter = (name: string) => screen.getByRole('img', { name })
  const set = (name: RegExp, ohms: number) => {
    press(slider(name), 'Home')
    press(slider(name), 'ArrowRight', ohms - 1)
  }
  const toggle = (user: ReturnType<typeof userEvent.setup>) => user.click(screen.getAllByRole('switch')[0]!)

  it('keeps the meters off until the student has guessed, then shows no difference', async () => {
    const user = await reach(0)
    expect(document.body.textContent).not.toMatch(/thevenin/i)
    expect(meter('Box A voltage: no reading')).toBeInTheDocument()
    pick(/which box will push more/i, 'a')
    await user.click(button(/connect both loads/i))
    for (const box of ['A', 'B']) {
      expect(meter(`Box ${box} voltage: 8.00 V`)).toBeInTheDocument()
      expect(meter(`Box ${box} current: 1.00 A`)).toBeInTheDocument()
    }
    expect(screen.getByText(/bigger battery gave it no advantage/i)).toBeInTheDocument()
  })

  it('moves both loads together, and never lets the boxes differ', async () => {
    const user = await reach(1)
    for (const [ohms, volts, amps] of [[2, '4.00', '2.00'], [20, '10.00', '0.50'], [4, '6.00', '1.50'], [6, '7.20', '1.20']] as const) {
      set(ohms % 4 ? /box a load/i : /box b load/i, ohms)
      for (const box of ['A', 'B']) {
        expect(meter(`Box ${box} voltage: ${volts} V`)).toBeInTheDocument()
        expect(meter(`Box ${box} current: ${amps} A`)).toBeInTheDocument()
      }
    }
    await user.click(screen.getByRole('switch', { name: /box b/i }))
    for (const box of ['A', 'B']) expect(meter(`Box ${box} voltage: 12.00 V`)).toBeInTheDocument()
    expect(screen.getByText(/not one difference/i)).toBeInTheDocument()
  })

  it('disproves that half the load gives half the voltage', async () => {
    const user = await reach(2)
    fireEvent.change(slider(/voltage once/i), { target: { value: '4' } })
    await user.click(button(/lock in my prediction/i))
    await user.click(button(/test it on the bench/i))
    expect(button(/record the reading/i)).toBeDisabled()
    await toggle(user)
    await user.click(button(/record the reading/i))
    expect(screen.getByText(/you predicted 4 v/i)).toHaveTextContent(/both boxes read 6 V.*doesn’t halve the voltage/i)
  })

  it('explains what is wrong with a build, and names the theorem only once it matches', async () => {
    await reach(4)
    press(slider(/battery cells/i), 'ArrowUp')
    expect(screen.getByText(/only the battery matters/i)).toHaveTextContent(/9\.00\sV instead of 12\.00\sV/)
    press(slider(/battery cells/i), 'End')
    expect(screen.getByText(/your battery is right/i)).toHaveTextContent(/too much/)
    set(/your box hidden coil/i, 2)
    expect(screen.getByText(/your battery is right/i)).toHaveTextContent(/too little/)
    expect(document.body.textContent).not.toMatch(/thevenin/i)
    set(/your box hidden coil/i, 4)
    expect(screen.getByText(/thevenin's theorem/i)).toBeInTheDocument()
    expect(screen.getByRole('group', { name: /6\.00 volts equals 12\.00 volts minus 1\.50 amperes times 4 ohms/i })).toBeInTheDocument()
  })

  it('opens the box, takes the battery out, then breaks the theorem with tungsten', async () => {
    const user = await reach(5)
    expect(screen.getByRole('group', { name: /inside: a battery of 18 V, a 6 Ω coil/i })).toBeInTheDocument()
    await user.click(button(/find the 12 v/i))
    expect(meter('Box A voltage: 12.00 V')).toBeInTheDocument()
    await user.click(button(/find the straight line/i))
    await user.click(button(/find the 4/i))
    expect(meter('Box A resistance: 4.00 Ω')).toBeInTheDocument()
    expect(meter('Your box resistance: 4.00 Ω')).toBeInTheDocument()
    await user.click(button(/break the rule/i))
    expect(screen.getByText(/the box gives/i)).toHaveTextContent(/5\.15 V and its stand-in 5\.86 V/)
    pick(/build a stand-in/i, 'heavy')
    await toggle(user)
    expect(screen.getByText(/the box gives/i)).toHaveTextContent(/12\.00 V and its stand-in 18\.48 V/)
  })

  it('checks all three jobs, explains each miss, and returns to the unplugged boxes', async () => {
    const user = await reach(6)
    const answer = slider(/voltage with the 3 Ω load/i)
    fireEvent.change(answer, { target: { value: '9' } })
    await user.click(button(/check my answer/i))
    expect(screen.getByText(/leaves no voltage for the hidden coil/i)).toBeInTheDocument()
    fireEvent.change(answer, { target: { value: '3' } })
    await user.click(button(/check my answer/i))
    expect(screen.getByText(/would need a hidden coil/i)).toHaveTextContent('6 Ω')
    fireEvent.change(answer, { target: { value: '4.5' } })
    await user.click(button(/check my answer/i))
    expect(meter('Supply voltage: 4.50 V')).toBeInTheDocument()
    await user.click(button(/next job/i))

    expect(meter('Old box voltage: no reading')).toBeInTheDocument()
    await toggle(user)
    expect(screen.getByText(/wrong battery/i)).toBeInTheDocument()
    await user.click(button(/try again/i))
    press(slider(/battery cells/i), 'ArrowUp', 3)
    set(/your box hidden coil/i, 9)
    await toggle(user)
    expect(screen.getByText(/you added the two coils/i)).toBeInTheDocument()
    await user.click(button(/try again/i))
    set(/your box hidden coil/i, 2)
    await toggle(user)
    expect(screen.getByText(/a perfect replacement/i)).toBeInTheDocument()
    await user.click(button(/next job/i))

    await toggle(user)
    expect(screen.getByText(/too much for the sensor/i)).toBeInTheDocument()
    await user.click(button(/try again/i))
    set(/box load/i, 6)
    await toggle(user)
    await user.click(button(/finish the lesson/i))
    expect(screen.getByRole('heading', { name: /mystery, solved/i })).toBeInTheDocument()
    expect(screen.getByText(/box a is warm/i).parentElement).toHaveTextContent(/1 A still goes round.*18 watts/)
    expect(localStorage.getItem('whylab.thevenin.finished')).not.toBeNull()
  })

  it('has a free lab with a lid, where the theorem is hidden until it is earned', async () => {
    const user = userEvent.setup()
    window.location.hash = '#/thevenin/lab'
    const { unmount } = render(<App />)
    expect(document.body.textContent).not.toMatch(/thevenin/i)
    await user.click(button(/record box a/i))
    expect(screen.getByRole('group', { name: /with 1 reading recorded/i })).toBeInTheDocument()
    fireEvent.change(slider(/coil across the terminals/i), { target: { value: '6' } })
    expect(meter('Box A voltage: 6.00 V')).toBeInTheDocument()
    expect(screen.getByRole('group', { name: /with 0 readings recorded/i })).toBeInTheDocument()
    pick(/box a’s lid/i, 'on')
    expect(screen.getByRole('img', { name: 'Box A, sealed' })).toBeInTheDocument()
    expect(screen.queryByRole('slider', { name: /coil across/i })).not.toBeInTheDocument()
    unmount()
    localStorage.setItem('whylab.thevenin.finished', 'yes')
    render(<App />)
    expect(screen.getByRole('group', { name: /equals stand-in battery minus/i })).toBeInTheDocument()
  })
})
