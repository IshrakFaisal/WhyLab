import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it } from 'vitest'
import { App } from '../../App'
import { button, pick, press, slider } from '../../tests/controls'

beforeEach(() => localStorage.clear())

describe('the shorted box lesson', () => {
  const reach = async (skips: number) => {
    const user = userEvent.setup()
    window.location.hash = '#/norton'
    render(<App />)
    for (let i = 0; i < skips; i += 1) await user.click(button(/skip this step/i))
    return user
  }
  const meter = (name: string) => screen.getByRole('img', { name })
  const setLoad = (name: RegExp, ohms: number) => {
    press(slider(name), 'Home')
    press(slider(name), 'ArrowRight', ohms)
  }
  const setCoil = (ohms: number) => {
    press(slider(/your box hidden coil/i), 'Home')
    press(slider(/your box hidden coil/i), 'ArrowRight', ohms - 1)
  }
  const source = () => slider(/steady source/i)
  const toggle = (user: ReturnType<typeof userEvent.setup>) => user.click(screen.getAllByRole('switch')[0]!)

  it('asks for a guess first, then shows plain wire carrying 3 A, not the 1 A inside', async () => {
    const user = await reach(0)
    expect(document.body.textContent).not.toMatch(/norton/i)
    expect(meter('Box A current: 0.00 A')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /join the terminals/i })).not.toBeInTheDocument()
    pick(/how much current/i, 'same')
    await user.click(button(/join the terminals/i))
    expect(meter('Box A current: 3.00 A')).toBeInTheDocument()
    expect(meter('Box A voltage: 0.00 V')).toBeInTheDocument()
    expect(screen.getByText(/the wire changed the circuit/i)).toBeInTheDocument()
  })

  it('ticks off the load that halves the current', async () => {
    await reach(1)
    for (const ohms of [12, 2, 20]) setLoad(/box a load/i, ohms)
    setLoad(/box a load/i, 4)
    expect(meter('Box A current: 1.50 A')).toBeInTheDocument()
    expect(screen.getByText(/exactly half goes missing/i)).toBeInTheDocument()
  })

  it('disproves that twice the load gets half the current', async () => {
    const user = await reach(2)
    fireEvent.change(slider(/current once/i), { target: { value: '0.75' } })
    await user.click(button(/lock in my prediction/i))
    await user.click(button(/test it on the bench/i))
    expect(button(/record the reading/i)).toBeDisabled()
    await toggle(user)
    await user.click(button(/record the reading/i))
    expect(screen.getByText(/you predicted 0\.75 a/i)).toHaveTextContent(/the box gives 1\sA.*doesn’t halve the current/i)
  })

  it('explains what is wrong with a build, and names the theorem only once it matches', async () => {
    await reach(4)
    expect(screen.queryByText(/only the source matters/i)).not.toBeInTheDocument()
    press(source(), 'End')
    expect(screen.getByText(/only the source matters/i)).toHaveTextContent(/4\.00\sA instead of 3\.00\sA/)
    press(source(), 'ArrowDown', 2)
    expect(screen.getByText(/your source is right/i)).toHaveTextContent(/too little/)
    setCoil(2)
    expect(screen.getByText(/your source is right/i)).toHaveTextContent(/too much/)
    expect(document.body.textContent).not.toMatch(/norton/i)
    setCoil(4)
    expect(screen.getByText(/norton's theorem/i)).toBeInTheDocument()
    expect(screen.getByRole('group', { name: /1\.50 amperes equals 3\.00 amperes minus 6\.00 volts divided by 4 ohms/i })).toBeInTheDocument()
  })

  it('switches the sources off, lines up three boxes, then breaks the theorem with a solar panel', async () => {
    const user = await reach(5)
    expect(meter('Your box current: 3.00 A')).toBeInTheDocument()
    await user.click(button(/find the missing current/i))
    await user.click(button(/find the 4/i))
    expect(screen.getByRole('group', { name: /a gap in place of the source/i })).toBeInTheDocument()
    for (const box of ['Box A', 'Your box']) expect(meter(`${box} resistance: 4.00 Ω`)).toBeInTheDocument()
    await user.click(button(/compare all three/i))
    for (const ohms of [0, 2, 20]) {
      setLoad(/box b load/i, ohms)
      const amps = (12 / (4 + ohms)).toFixed(2)
      for (const box of ['Box A', 'Box B', 'Your box']) expect(meter(`${box} current: ${amps} A`)).toBeInTheDocument()
    }
    await user.click(button(/break the rule/i))
    setLoad(/solar panel load/i, 4)
    expect(screen.getByText(/the panel gives/i)).toHaveTextContent(/2\.534 A and its stand-in 1\.50 A/)
    setLoad(/solar panel load/i, 0)
    expect(screen.getByText(/the panel gives/i)).toHaveTextContent(/3\.00 A and its stand-in 3\.00 A/)
  })

  it('checks all three jobs, explains each miss, and compares the heat inside', async () => {
    const user = await reach(6)
    const answer = slider(/current through plain wire/i)
    fireEvent.change(answer, { target: { value: '1.5' } })
    await user.click(button(/check my answer/i))
    expect(screen.getByText(/that is the current through/i)).toBeInTheDocument()
    fireEvent.change(answer, { target: { value: '3' } })
    await user.click(button(/check my answer/i))
    expect(screen.getByText(/would need a hidden coil/i)).toHaveTextContent('2.5 Ω')
    fireEvent.change(answer, { target: { value: '2.5' } })
    await user.click(button(/check my answer/i))
    expect(meter('Supply current: 2.50 A')).toBeInTheDocument()
    await user.click(button(/next job/i))

    press(source(), 'Home')
    press(source(), 'ArrowUp', 2)
    await toggle(user)
    expect(screen.getByText(/what flows in the top box with nothing connected/i)).toBeInTheDocument()
    await user.click(button(/try again/i))
    press(source(), 'ArrowUp')
    setCoil(9)
    await toggle(user)
    expect(screen.getByText(/you added the two coils/i)).toBeInTheDocument()
    await user.click(button(/try again/i))
    setCoil(2)
    await toggle(user)
    expect(screen.getByText(/a perfect replacement/i)).toBeInTheDocument()
    await user.click(button(/next job/i))

    await toggle(user)
    expect(screen.getByText(/not enough for the heater/i)).toBeInTheDocument()
    await user.click(button(/try again/i))
    setLoad(/driver load/i, 0)
    await toggle(user)
    expect(screen.getByText(/too much for the heater/i).parentElement).toHaveTextContent(/plain wire carries all 3 A/i)
    await user.click(button(/try again/i))
    setLoad(/driver load/i, 3)
    await toggle(user)
    await user.click(button(/finish the lesson/i))
    expect(screen.getByRole('heading', { name: /mystery, solved/i })).toBeInTheDocument()
    expect(screen.getAllByRole('row').slice(1).map((row) => row.textContent)).toEqual(['Box A18 W54 W', 'Box B0 W36 W', 'Your box36 W0 W'])
    expect(localStorage.getItem('whylab.norton.finished')).not.toBeNull()
  })

  it('has a free lab where the theorem is hidden until it is earned', async () => {
    const user = userEvent.setup()
    window.location.hash = '#/norton/lab'
    const { unmount } = render(<App />)
    expect(document.body.textContent).not.toMatch(/norton/i)
    setLoad(/box a load/i, 0)
    await user.click(button(/record box a/i))
    expect(screen.getByRole('group', { name: /with 1 reading recorded/i })).toBeInTheDocument()
    fireEvent.change(slider(/coil in the battery’s way/i), { target: { value: '9' } })
    expect(meter('Box A current: 2.00 A')).toBeInTheDocument()
    expect(screen.getByRole('group', { name: /with 0 readings recorded/i })).toBeInTheDocument()
    unmount()
    localStorage.setItem('whylab.norton.finished', 'yes')
    render(<App />)
    expect(screen.getByRole('group', { name: /equals steady source minus/i })).toBeInTheDocument()
  })
})
