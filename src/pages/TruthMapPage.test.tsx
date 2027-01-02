import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { KCL_MAP } from '../simulations/kcl/kcl-map'
import { OHMS_LAW_MAP } from '../simulations/ohms-law/ohms-law-map'
import { TruthMapPage } from './TruthMapPage'

const formulaInput = () => screen.getByLabelText(/your formula/i)
const truthMap = () => screen.getByRole('img', { name: /truth map/i })
const result = () => screen.getByRole('status', { name: /selected point/i })
const moveSlider = (name: RegExp, value: number) =>
  fireEvent.change(screen.getByRole('slider', { name }), { target: { value: String(value) } })

async function typeFormula(text: string) {
  const user = userEvent.setup()
  await user.clear(formulaInput())
  if (text) await user.type(formulaInput(), text)
}

describe('Truth Map page', () => {
  it('starts with 10*I holding at 10 Ω on a narrow part of the map', () => {
    render(<TruthMapPage subject={OHMS_LAW_MAP} />)
    expect(formulaInput()).toHaveValue('10*I')
    expect(truthMap()).toHaveAccessibleName(/560 of 11,200/)
    expect(screen.getByText('5.0%')).toBeInTheDocument()
    expect(result()).toHaveTextContent(/holds/i)
  })

  it('shows the prediction, model result and difference where 10*I fails', () => {
    render(<TruthMapPage subject={OHMS_LAW_MAP} />)
    moveSlider(/resistance/i, 20)
    expect(result()).toHaveTextContent('20 Ω')
    expect(result()).toHaveTextContent(/your formula\s*10 V/i)
    expect(result()).toHaveTextContent(/model\s*20 V/i)
    expect(result()).toHaveTextContent(/difference\s*−10 V \(50%\)/i)
    expect(result()).toHaveTextContent(/fails/i)
  })

  it('redraws when the formula changes, without calling full agreement a proof', async () => {
    render(<TruthMapPage subject={OHMS_LAW_MAP} />)
    await typeFormula('I*R')
    expect(truthMap()).toHaveAccessibleName(/11,200 of 11,200/)
    expect(screen.getByText('100%')).toBeInTheDocument()
    expect(screen.getByText(/not a proof/i)).toBeInTheDocument()
  })

  it('makes I*R lose territory when the resistor heats up', async () => {
    render(<TruthMapPage subject={OHMS_LAW_MAP} />)
    await typeFormula('I*R')
    await userEvent.click(screen.getByRole('switch', { name: /heat up/i }))
    expect(truthMap()).toHaveAccessibleName(/4,058 of 11,200/)
    expect(screen.getByText('36.2%')).toBeInTheDocument()
    expect(screen.getByText(/simplified model/i)).toBeInTheDocument()
  })

  it.each([
    ['', /type a formula/i],
    ['10*X', /"X" is not a variable/],
    ['sin(I)', /functions .* not supported/i],
    ['I/0', /divides by zero/i],
    ['I/(R-R)', /divides by zero/i],
  ])('explains %j and hides the map', async (source, message) => {
    render(<TruthMapPage subject={OHMS_LAW_MAP} />)
    await typeFormula(source)
    expect(formulaInput()).toHaveAccessibleDescription(message)
    expect(formulaInput()).toBeInvalid()
    expect(screen.queryByRole('img', { name: /truth map/i })).not.toBeInTheDocument()
  })

  it('recovers after an invalid formula', async () => {
    render(<TruthMapPage subject={OHMS_LAW_MAP} />)
    await typeFormula('10*')
    expect(formulaInput()).toBeInvalid()
    await typeFormula('I+R')
    expect(formulaInput()).toBeValid()
    expect(truthMap()).toHaveAccessibleName(/388 of 11,200/)
  })

  it('keeps the map when only the selected point divides by zero', async () => {
    render(<TruthMapPage subject={OHMS_LAW_MAP} />)
    await typeFormula('I/(R-10)')
    expect(result()).toHaveTextContent(/divides by zero/i)
    expect(truthMap()).toBeInTheDocument()
  })

  it('says how many points are undefined and does not count them as holding', async () => {
    render(<TruthMapPage subject={OHMS_LAW_MAP} />)
    await typeFormula('(R-10)^0.5')
    expect(screen.getByText(/points could not be calculated/i)).toBeInTheDocument()
  })
})

describe('the fork', () => {
  it('opens with "current splits equally", which fails at 10 Ω and 20 Ω', () => {
    render(<TruthMapPage subject={KCL_MAP} />)
    expect(formulaInput()).toHaveValue('I/2')
    expect(result()).toHaveTextContent(/holds/i)
    moveSlider(/branch 2/i, 20)
    expect(result()).toHaveTextContent(/your formula\s*0.9 A/i)
    expect(result()).toHaveTextContent(/model\s*1.2 A/i)
    expect(result()).toHaveTextContent(/fails/i)
  })

  it.each(['I-I2', 'I*R2/(R1+R2)', '12/R1'])('agrees everywhere with %s', async (formula) => {
    render(<TruthMapPage subject={KCL_MAP} />)
    await typeFormula(formula)
    expect(truthMap()).toHaveAccessibleName(/14,400 of 14,400/)
  })

  it('names the right quantities in its messages', async () => {
    render(<TruthMapPage subject={KCL_MAP} />)
    await typeFormula('')
    expect(formulaInput()).toHaveAccessibleDescription('Type a formula for I1, for example I/2.')
    await typeFormula('X')
    expect(formulaInput()).toHaveAccessibleDescription(/use I, I2, R1 and R2/i)
  })
})
