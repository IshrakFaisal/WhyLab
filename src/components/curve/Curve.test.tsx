import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { LOOPING, ROOT_TWO } from '../../simulations/newton-raphson/curves'
import { CurveBench } from './CurveBench'
import { GapPlot } from './GapPlot'
import { LiveStep } from './Symbols'

const bench = { at: { spec: ROOT_TWO, start: 1 }, rounds: 0 }

describe('the curve bench', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('says where the guess is, and how many digits are right', () => {
    const { rerender } = render(<CurveBench {...bench} counter />)
    expect(screen.getByRole('img', { name: 'Curve x² − 2. The guess is 1, where the height is −1 and the slope is 2' })).toBeInTheDocument()
    rerender(<CurveBench {...bench} rounds={4} counter />)
    expect(screen.getByRole('img', { name: 'Guess 1.414213562375. 11 decimals right.' })).toBeInTheDocument()
  })

  it('stops offering lines when there are none left, and says why', () => {
    const onFollow = vi.fn()
    const { rerender } = render(<CurveBench at={{ spec: LOOPING, start: 0 }} rounds={2} onFollow={onFollow} />)
    expect(screen.getByRole('button', { name: 'Going round for ever' })).toBeDisabled()
    rerender(<CurveBench at={{ spec: ROOT_TWO, start: 0 }} rounds={0} onFollow={onFollow} />)
    fireEvent.click(screen.getByRole('button', { name: 'Follow the line' }))
    expect(onFollow).toHaveBeenCalledOnce()
    rerender(<CurveBench at={{ spec: ROOT_TWO, start: 0 }} rounds={0} stuck onFollow={onFollow} />)
    expect(screen.getByRole('button', { name: 'It never comes down' })).toBeDisabled()
  })

  it('can be set by slider', () => {
    const onStart = vi.fn()
    render(<CurveBench {...bench} onStart={onStart} />)
    fireEvent.change(screen.getByRole('slider', { name: 'Start' }), { target: { value: '2.5' } })
    expect(onStart).toHaveBeenCalledWith(2.5)
  })

  it('rolls the bead down the line, then rests on the new guess', () => {
    vi.useFakeTimers({ toFake: ['requestAnimationFrame', 'cancelAnimationFrame', 'performance'] })
    vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener: () => {}, removeEventListener: () => {} }))
    const { container, rerender } = render(<CurveBench {...bench} />)
    rerender(<CurveBench {...bench} rounds={1} />)
    const label = () => [...container.querySelectorAll('text')].some((text) => text.textContent === 'x = 1.5')
    expect(label()).toBe(false)
    act(() => vi.advanceTimersByTime(1500))
    expect(label()).toBe(true)
    // Changing the curve while the bead rolls puts it on the new start at once.
    rerender(<CurveBench {...bench} rounds={2} />)
    rerender(<CurveBench at={{ spec: LOOPING, start: 2 }} rounds={0} />)
    expect([...container.querySelectorAll('text')].some((text) => text.textContent === 'x = 2')).toBe(true)
    expect(container.innerHTML).not.toContain('NaN')
    vi.useRealTimers()
  })
})

describe('the figures beside it', () => {
  it('reads out the gaps', () => {
    render(<GapPlot gaps={[0.414, 0.0858, 1e-14]} />)
    expect(screen.getByRole('img')).toHaveAccessibleName('Distance from the crossing by lines followed: after 0, 0.41; after 1, 0.086; after 2, too small to measure')
  })

  it('puts negative numbers in brackets, and has no answer on a level line', () => {
    const { container, rerender } = render(<LiveStep line={{ x: 1, height: -2, slope: 2, next: 2 }} />)
    expect(container).toHaveTextContent('1 − (−2) ÷ 2 = 2')
    rerender(<LiveStep line={{ x: 0, height: -2, slope: 0, next: Infinity }} />)
    expect(container).toHaveTextContent('has no answer')
  })
})
