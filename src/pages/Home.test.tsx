import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { App } from '../App'
import { saveFinished } from '../utils/progress'

const heatSwitch = () => screen.getByRole('switch', { name: 'Heat the wire' })

describe('the home page', () => {
  beforeEach(() => {
    localStorage.clear()
    window.location.hash = ''
    vi.useFakeTimers()
  })
  afterEach(() => vi.useRealTimers())

  it('closes the switch once by itself, then leaves it to the visitor', () => {
    render(<App />)
    expect(heatSwitch()).not.toBeChecked()
    act(() => vi.advanceTimersByTime(1000))
    expect(heatSwitch()).toBeChecked()
    fireEvent.click(heatSwitch())
    act(() => vi.advanceTimersByTime(5000))
    expect(heatSwitch()).not.toBeChecked()
  })

  it('leads to the first puzzle that is not solved yet', () => {
    const { unmount } = render(<App />)
    expect(screen.getByRole('link', { name: 'Start with puzzle 1' })).toHaveAttribute('href', '#/ohms-law')
    unmount()
    saveFinished('ohms-law')
    render(<App />)
    expect(screen.getByRole('link', { name: 'Carry on with puzzle 2' })).toHaveAttribute('href', '#/kcl')
  })

  it('names a law only once it has been found', () => {
    saveFinished('kcl')
    render(<App />)
    expect(screen.getByRole('link', { name: /a second coil joins in/i })).toHaveTextContent(/Solved: Kirchhoff's current law/)
    expect(document.body.textContent).not.toMatch(/Ohm's law|voltage law|Thevenin|Norton/)
  })

  it('numbers the puzzles from basic to advanced', () => {
    render(<App />)
    expect(screen.getAllByRole('link', { name: /Start puzzle \d/ }).map((link) => link.getAttribute('href'))).toEqual(['#/ohms-law', '#/kcl', '#/kvl', '#/thevenin', '#/norton', '#/dijkstra', '#/momentum', '#/newton-raphson', '#/greedy'])
    expect(screen.getAllByRole('heading', { level: 3 }).map((h) => h.textContent)).toEqual(['Basic', 'Intermediate', 'Advanced', 'Beyond circuits', 'Planned'])
  })

  it('counts a law found by the second way', () => {
    saveFinished('ohms-law', 'second-way')
    render(<App />)
    expect(screen.getByText(/You have found 1\./)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Carry on with puzzle 2' })).toBeInTheDocument()
  })

  it('offers no next puzzle when every one is solved', () => {
    for (const id of ['ohms-law', 'kcl', 'kvl', 'thevenin', 'norton', 'dijkstra', 'momentum', 'newton-raphson', 'greedy'] as const) saveFinished(id)
    render(<App />)
    expect(screen.queryByRole('link', { name: /^(Start|Carry on) with/ })).not.toBeInTheDocument()
  })
})
