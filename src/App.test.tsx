import { fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it } from 'vitest'
import { App } from './App'
import { button, pick, press, slider, visit } from './tests/controls'

beforeEach(() => {
  localStorage.clear()
  window.location.hash = '#/ohms-law'
})

async function reachMeasure() {
  const user = userEvent.setup()
  render(<App />)
  for (let i = 0; i < 3; i += 1) await user.click(button(/skip this step/i))
  return user
}

async function reachDiscover() {
  const user = await reachMeasure()
  const record = () => user.click(button(/^record /i))
  press(slider(/battery/i), 'Home')
  press(slider(/battery/i), 'ArrowUp', 2)
  await record()
  press(slider(/battery/i), 'ArrowUp')
  await record()
  press(slider(/battery/i), 'ArrowUp')
  await record()
  press(slider(/battery/i), 'End')
  await record()
  press(slider(/sliding contact/i), 'End')
  await record()
  press(slider(/battery/i), 'ArrowDown', 2)
  await record()
  press(slider(/battery/i), 'ArrowDown', 2)
  await record()
  await user.click(button(/find the pattern/i))
  return user
}

describe('the guided lesson', () => {
  it('opens with the mystery and gives nothing away', () => {
    render(<App />)
    expect(screen.getByRole('heading', { name: /one battery, two coils/i })).toBeInTheDocument()
    expect(document.body.textContent).not.toMatch(/ohm|resistance|V = I/i)
  })

  it('asks for a hunch before the switch works, then reveals the result', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.click(screen.getByLabelText('The long coil'))
    fireEvent.click(screen.getByRole('switch'))
    expect(screen.getByText(/only the short coil glows/i)).toBeInTheDocument()
    expect(screen.getByText(/you expected the long coil/i)).toBeInTheDocument()
    await user.click(button(/find out why/i))
    expect(screen.getByRole('heading', { name: /get your hands on it/i })).toHaveFocus()
  })

  it('compares the prediction with the measurement', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.click(button(/skip this step/i))
    await user.click(button(/skip this step/i))
    press(slider(/predicted current/i), 'Home')
    press(slider(/predicted current/i), 'PageUp', 3)
    await user.click(screen.getByLabelText('Double'))
    await user.click(button(/lock in/i))
    await user.click(button(/test it on the bench/i))
    press(slider(/battery/i), 'End')
    await user.click(button(/record 12\.0 V, 1\.20 A/i))
    expect(screen.getByText(/you predicted 0\.90 A at 12 V/i)).toBeInTheDocument()
  })

  it('shows the reading that breaks a wrong rule, then accepts V = I × R', async () => {
    const user = await reachDiscover()
    pick(/combine v and i/i, '*')
    expect(screen.getByText(/not that one/i)).toBeInTheDocument()
    pick(/combine v and i/i, '/')
    expect(document.body).toHaveTextContent('stays the same for each coil: 10 at 10 cm and 20 at 20 cm.')

    pick(/first quantity/i, 'I')
    pick(/operation/i, '+')
    pick(/second quantity/i, 'R')
    await user.click(button(/test it on my 7 readings/i))
    expect(screen.getByText(/predicts 10\.3 V, but you measured 3\.0 V/i)).toBeInTheDocument()

    pick(/operation/i, '*')
    await user.click(button(/test it on my 7 readings/i))
    expect(screen.getByText(/matches all 7 readings/i)).toBeInTheDocument()
    expect(screen.getByText(/empirical law/i)).toBeInTheDocument()
  })

  it('accepts R × I as the same rule', async () => {
    const user = await reachDiscover()
    pick(/combine v and i/i, '/')
    pick(/first quantity/i, 'R')
    pick(/operation/i, '*')
    pick(/second quantity/i, 'I')
    await user.click(button(/test it on my/i))
    expect(screen.getByText(/matches all/i)).toBeInTheDocument()
  })

  it('explains the law link by link, then shows where tungsten leaves it', async () => {
    const user = userEvent.setup()
    render(<App />)
    for (let i = 0; i < 5; i += 1) await user.click(button(/skip this step/i))
    for (const next of [/what the push does/i, /what current counts/i, /join the links/i, /break the rule/i]) await user.click(button(next))
    await user.click(screen.getByLabelText('Tungsten'))
    expect(screen.getByText(/no longer describes this coil with one fixed R/i)).toBeInTheDocument()
    expect(screen.getByText(/charge and energy are still conserved/i)).toBeInTheDocument()
  })

  it('checks a job, explains a miss, and finishes the lesson', async () => {
    const user = userEvent.setup()
    render(<App />)
    for (let i = 0; i < 6; i += 1) await user.click(button(/skip this step/i))
    const close = () => fireEvent.click(screen.getByRole('switch'))

    press(slider(/sliding contact/i), 'Home')
    close()
    expect(screen.getByText(/too much current/i)).toBeInTheDocument()
    await user.click(button(/try again/i))
    press(slider(/sliding contact/i), 'Home')
    press(slider(/sliding contact/i), 'ArrowRight', 6)
    close()
    expect(screen.getByText(/exactly 1\.5 A/i)).toBeInTheDocument()

    await user.click(button(/next job/i))
    press(slider(/battery/i), 'Home')
    press(slider(/battery/i), 'ArrowUp', 4)
    close()
    await user.click(button(/next job/i))
    press(slider(/sliding contact/i), 'Home')
    press(slider(/sliding contact/i), 'ArrowRight')
    close()
    await user.click(button(/finish the lesson/i))
    expect(screen.getByRole('heading', { name: /the mystery, solved/i })).toHaveFocus()
    expect(localStorage.getItem('whylab.ohms-law.finished')).not.toBeNull()
  })
})

describe('the free lab', () => {
  it('keeps the law hidden until the lesson is finished', () => {
    window.location.hash = '#/ohms-law/lab'
    const { unmount } = render(<App />)
    expect(screen.queryByRole('group', { name: /v equals i times r/i })).not.toBeInTheDocument()
    unmount()
    localStorage.setItem('whylab.ohms-law.finished', 'yes')
    render(<App />)
    expect(screen.getByRole('group', { name: /v equals i times r/i })).toBeInTheDocument()
  })

  it('records and clears readings', async () => {
    const user = userEvent.setup()
    window.location.hash = '#/ohms-law/lab'
    render(<App />)
    await user.click(button(/record 6\.0 V/i))
    expect(screen.getByRole('table')).toHaveTextContent('0.60 A')
    await user.click(screen.getByLabelText('Current, length'))
    expect(screen.getByRole('group', { name: /current against coil length, 1 reading/i })).toBeInTheDocument()
    await user.click(button(/clear/i))
    expect(screen.queryByRole('table')).not.toBeInTheDocument()
  })
})

describe('choosing a puzzle', () => {
  it('offers every puzzle without naming their laws', () => {
    window.location.hash = ''
    render(<App />)
    expect(screen.getByRole('link', { name: /one battery, two coils/i })).toHaveAttribute('href', '#/ohms-law')
    expect(screen.getByRole('link', { name: /a second coil joins in/i })).toHaveAttribute('href', '#/kcl')
    expect(screen.getByRole('link', { name: /the dead circuit/i })).toHaveAttribute('href', '#/kvl')
    expect(document.body.textContent).not.toMatch(/ohm's|current law|voltage law|thevenin|norton|dijkstra|momentum|newton|raphson|greedy/i)
    expect(screen.getByRole('link', { name: /two sealed boxes/i })).toHaveAttribute('href', '#/thevenin')
    expect(screen.getByRole('link', { name: /a wire across the box/i })).toHaveAttribute('href', '#/norton')
    expect(screen.getByRole('link', { name: /twenty-one routes/i })).toHaveAttribute('href', '#/dijkstra')
    expect(screen.getByRole('link', { name: /two ways to crash/i })).toHaveAttribute('href', '#/momentum')
    expect(screen.getByRole('link', { name: /hunting for √2/i })).toHaveAttribute('href', '#/newton-raphson')
    expect(screen.getByRole('link', { name: /biggest coin first/i })).toHaveAttribute('href', '#/greedy')
    expect(screen.getByText(/planned/i).parentElement).toHaveTextContent(/Hooke’s law, Central limit theorem/)
  })

  it('names a law once its lesson is finished', () => {
    localStorage.setItem('whylab.kcl.finished', 'yes')
    window.location.hash = '#/not-a-page'
    render(<App />)
    expect(screen.getByRole('link', { name: /solved: kirchhoff's current law/i })).toBeInTheDocument()
  })
})

describe('the fork lesson', () => {
  const open = async (skips: number) => {
    const user = userEvent.setup()
    window.location.hash = '#/kcl'
    render(<App />)
    for (let i = 0; i < skips; i += 1) await user.click(button(/skip this step/i))
    return user
  }
  const meter = (name: RegExp) => screen.getByRole('img', { name })
  const toggle = (name: RegExp) => fireEvent.click(screen.getByRole('switch', { name }))

  it('opens with a puzzle, then shows the first coil does not dim', async () => {
    const user = await open(0)
    expect(document.body.textContent).not.toMatch(/kirchhoff|I₁/i)
    toggle(/branch 2/i) // locked until the student has made a guess
    expect(meter(/^main current/i)).toHaveAccessibleName('Main current: 3.00 A')
    await user.click(screen.getByLabelText('It dims'))
    toggle(/branch 2/i)
    expect(screen.getByText('The first coil stays at 3.00 A.')).toBeInTheDocument()
    expect(meter(/^main current/i)).toHaveAccessibleName('Main current: 6.00 A')
    expect(meter(/^branch 1 current/i)).toHaveAccessibleName('Branch 1 current: 3.00 A')
  })

  it('ticks each discovery off as it happens', async () => {
    await open(1)
    press(slider(/branch 2 contact/i), 'End')
    expect(screen.getByText(/does not simply split in half/i)).toBeInTheDocument()
    press(slider(/branch 2 contact/i), 'Home')
    expect(button(/make a prediction/i)).toBeEnabled()
  })

  it('compares both predictions with the meters', async () => {
    const user = await open(2)
    expect(meter(/^main current/i)).toHaveAccessibleName('Main current: 0.00 A')
    fireEvent.change(slider(/branch 1, 10/i), { target: { value: '0.9' } })
    fireEvent.change(slider(/branch 2, 20/i), { target: { value: '0.9' } })
    await user.click(screen.getByLabelText('Less'))
    await user.click(button(/lock in/i))
    await user.click(button(/test it on the bench/i))
    toggle(/main switch/i)
    await user.click(button(/record all four/i))
    expect(document.body).toHaveTextContent('You predicted 0.90 A and 0.90 A. They read 1.20 A and 0.60 A.')
    expect(document.body).toHaveTextContent('You expected less on the way back.')
  })

  it('shows the reading that breaks a wrong balance, then reveals the law', async () => {
    await open(4)
    pick(/main current/i, '1')
    pick(/branch 1 current/i, '-1')
    expect(document.body).toHaveTextContent('Not yet. With 10 Ω and 20 Ω, the total is 0.60 A.')
    pick(/branch 2 current/i, '-1')
    expect(screen.getByRole('group', { name: /main current equals branch 1 plus branch 2/i })).toBeInTheDocument()
    expect(screen.getByText(/conservation principle/i)).toBeInTheDocument()
  })

  it('shows that a capacitor at the junction needs counting too', async () => {
    const user = await open(5)
    for (const next of [/where charge can go/i, /why it can’t stay/i, /join the links/i, /break the rule/i]) await user.click(button(next))
    expect(screen.getByText(/the simple rule fails/i)).toBeInTheDocument()
    expect(meter(/^arriving/i)).toHaveAccessibleName('Arriving: 3.00 A')
    fireEvent.change(slider(/time since/i), { target: { value: '8' } })
    expect(screen.getByText(/the simple rule works again/i)).toBeInTheDocument()
    expect(screen.getByText(/charge is conserved throughout/i)).toBeInTheDocument()
  })

  it('checks all three jobs and finishes', async () => {
    const user = await open(6)
    expect(meter(/^bottom wire/i)).toHaveAccessibleName('Bottom wire: no reading')
    fireEvent.change(slider(/current/i), { target: { value: '1' } })
    await user.click(button(/check my answer/i))
    expect(screen.getByText(/check the direction/i)).toBeInTheDocument()
    await user.click(screen.getByLabelText('Leaving'))
    await user.click(button(/check my answer/i))
    expect(screen.getByText('Balanced.')).toBeInTheDocument()

    await user.click(button(/next job/i))
    press(slider(/branch 2 contact/i), 'Home')
    toggle(/main switch/i)
    expect(screen.getByText('The fuse blew.')).toBeInTheDocument()
    await user.click(button(/try again/i))
    press(slider(/branch 2 contact/i), 'ArrowRight', 6)
    toggle(/main switch/i)
    expect(screen.getByText('As much as the fuse allows.')).toBeInTheDocument()

    await user.click(button(/next job/i))
    press(slider(/branch 1 contact/i), 'Home')
    press(slider(/branch 1 contact/i), 'ArrowRight', 6)
    press(slider(/branch 2 contact/i), 'Home')
    press(slider(/branch 2 contact/i), 'ArrowRight', 18)
    toggle(/main switch/i)
    await user.click(button(/finish the lesson/i))
    expect(screen.getByRole('heading', { name: /the mystery, solved/i })).toHaveFocus()
    expect(localStorage.getItem('whylab.kcl.finished')).not.toBeNull()
  })

  it('has a free lab that records all four meters and hides the law until it is earned', async () => {
    const user = userEvent.setup()
    window.location.hash = '#/kcl/lab'
    render(<App />)
    expect(screen.queryByRole('group', { name: /main current equals/i })).not.toBeInTheDocument()
    await user.click(button(/record all four/i))
    expect(within(screen.getByRole('table')).getByRole('row', { name: /10 and 20/i })).toHaveTextContent('1.801.200.601.80')
    toggle(/branch 2 switch/i)
    expect(button(/record all four/i)).toBeDisabled()
    await user.click(button(/clear/i))
    expect(screen.queryByRole('table')).not.toBeInTheDocument()
  })
})

it('remembers the lesson step while the student visits another page', async () => {
  const user = userEvent.setup()
  render(<App />)
  await user.click(button(/skip this step/i))
  visit('#/ohms-law/truth-map')
  expect(screen.getByRole('heading', { name: /where is your formula true/i })).toBeInTheDocument()
  visit('#/ohms-law')
  expect(screen.getByRole('heading', { name: /get your hands on it/i })).toBeInTheDocument()
})

describe('the loop lesson', () => {
  const reach = async (skips: number) => {
    const user = userEvent.setup()
    window.location.hash = '#/kvl'
    render(<App />)
    for (let i = 0; i < skips; i += 1) await user.click(button(/skip this step/i))
    return user
  }
  const meter = (name: string) => screen.getByRole('img', { name })
  const coil = (n: number, steps: number) => {
    press(slider(new RegExp(`coil ${n} contact`, 'i')), 'Home')
    press(slider(new RegExp(`coil ${n} contact`, 'i')), 'ArrowRight', steps)
  }
  const toggle = (user: ReturnType<typeof userEvent.setup>) => user.click(screen.getByRole('switch'))

  it('keeps the gap’s voltage and its landscape hidden until the student measures it', async () => {
    const user = await reach(0)
    expect(document.body.textContent).not.toMatch(/kirchhoff/i)
    expect(screen.queryByRole('img', { name: /voltage along the loop/i })).not.toBeInTheDocument()
    expect(screen.queryByRole('img', { name: 'Switch voltage: 12.00 V' })).not.toBeInTheDocument()
    pick(/across the open gap/i, 'none')
    await user.click(button(/touch the probes/i))
    expect(meter('Switch voltage: 12.00 V')).toBeInTheDocument()
    expect(screen.getByText(/no current doesn’t mean no voltage/i)).toBeInTheDocument()
    expect(screen.getByRole('img', { name: /voltage along the loop/i })).toBeInTheDocument()
  })

  it('disproves equal sharing: 1, 2 and 3 Ω take 2, 4 and 6 V', async () => {
    const user = await reach(2)
    for (const n of [1, 2, 3]) fireEvent.change(slider(new RegExp(`coil ${n}, `, 'i')), { target: { value: '4' } })
    await user.click(button(/lock in my predictions/i))
    await user.click(button(/test it on the bench/i))
    await toggle(user)
    await user.click(button(/record the voltages/i))
    expect(screen.getByText(/you predicted 4, 4, 4 v/i)).toHaveTextContent(/2, 4 and 6 V.*don’t share equally/)
    for (const [n, volts] of [[1, '2.00'], [2, '4.00'], [3, '6.00']]) expect(meter(`Coil ${n} voltage: ${volts} V`)).toBeInTheDocument()
  })

  it('shows how far a wrong walk misses, then reveals a law that works both ways round', async () => {
    const user = await reach(4)
    pick(/^battery$/i, '1')
    pick(/^coil 1$/i, '-1')
    pick(/^coil 2$/i, '-1')
    pick(/^coil 3$/i, '1')
    expect(screen.getByText(/not yet/i)).toHaveTextContent(/12\.00\sV too high/)
    expect(document.body.textContent).not.toMatch(/kirchhoff/i)
    pick(/^coil 3$/i, '-1')
    expect(screen.getByText(/kirchhoff's voltage law/i)).toBeInTheDocument()
    expect(screen.getByText(/walking this way/i)).toHaveTextContent('+12.00 −2.00 −4.00 −6.00 = 0')
    await user.click(button(/walk the other way/i))
    expect(screen.getByText(/walking the other way/i)).toHaveTextContent('−12.00 +2.00 +4.00 +6.00 = 0')
  })

  it('shows that a changing magnetic field needs counting too', async () => {
    const user = await reach(5)
    for (const name of [/what a place/i, /go all the way/i, /why the shares/i, /break the rule/i]) await user.click(button(name))
    expect(screen.getByText(/while the field is steady/i)).toBeInTheDocument()
    fireEvent.change(slider(/how fast/i), { target: { value: '4' } })
    expect(meter('Top coil voltage: 1.00 V')).toBeInTheDocument()
    expect(meter('Bottom coil voltage: 3.00 V')).toBeInTheDocument()
    expect(screen.getByText(/1\.00 V \+|induced$/)).toHaveTextContent('1.00 V + 3.00 V = 4.00 V induced')
    expect(screen.getByText(/energy is still conserved/i)).toBeInTheDocument()
  })

  it('checks all three jobs, explains each miss, and returns to the dead circuit', async () => {
    const user = await reach(6)
    const answer = slider(/bottom coil’s voltage/i)
    fireEvent.change(answer, { target: { value: '10' } })
    await user.click(button(/check my answer/i))
    expect(screen.getByText(/with your answer/i)).toHaveTextContent('6 V below its start')
    fireEvent.change(answer, { target: { value: '4' } })
    await user.click(button(/check my answer/i))
    await user.click(button(/next job/i))

    await toggle(user)
    expect(screen.getByText(/too much for the sensor/i)).toBeInTheDocument()
    await user.click(button(/try again/i))
    coil(3, 2)
    await toggle(user)
    expect(screen.getByText(/exactly what the sensor needs/i)).toBeInTheDocument()
    await user.click(button(/next job/i))

    await toggle(user)
    expect(screen.getByText(/wrong battery/i)).toBeInTheDocument()
    await user.click(button(/try again/i))
    press(slider(/battery/i), 'ArrowDown', 2)
    await toggle(user)
    expect(screen.getByText(/right battery, wrong coils/i)).toBeInTheDocument()
    await user.click(button(/try again/i))
    coil(1, 1)
    coil(2, 2)
    coil(3, 3)
    await toggle(user)
    await user.click(button(/finish the lesson/i))
    expect(screen.getByRole('heading', { name: /mystery, solved/i })).toBeInTheDocument()
    expect(meter('Switch voltage: 12.00 V')).toBeInTheDocument()
    expect(localStorage.getItem('whylab.kvl.finished')).not.toBeNull()
  })

  it('has a free lab that hides the law until it is earned, and records only live circuits', async () => {
    const user = userEvent.setup()
    window.location.hash = '#/kvl/lab'
    const { unmount } = render(<App />)
    expect(screen.queryByRole('group', { name: /battery voltage equals/i })).not.toBeInTheDocument()
    await user.click(button(/record the voltages/i))
    expect(screen.getByRole('rowheader', { name: '2, 4, 6' })).toBeInTheDocument()
    await user.click(button(/clear/i))
    await toggle(user)
    expect(button(/record the voltages/i)).toBeDisabled()
    unmount()
    localStorage.setItem('whylab.kvl.finished', 'yes')
    render(<App />)
    expect(screen.getByRole('group', { name: /battery voltage equals/i })).toBeInTheDocument()
  })
})
