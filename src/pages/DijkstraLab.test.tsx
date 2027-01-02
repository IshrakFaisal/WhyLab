import { fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it } from 'vitest'
import { App } from '../App'
import { saveFinished } from '../utils/progress'

const click = (name: string | RegExp) => userEvent.click(screen.getByRole('button', { name }))
const stepToEnd = () => fireEvent.change(screen.getByRole('slider', { name: 'Towns locked' }), { target: { value: '9' } })
const open = (page: string) => {
  window.location.hash = `#/dijkstra/${page}`
  render(<App />)
}
beforeEach(() => localStorage.clear())

describe('the free lab', () => {
  it('steps to the cheapest route, and back', async () => {
    open('lab')
    await click('One step on')
    expect(screen.getByText('C is locked at 2.')).toBeInTheDocument()
    await click('One step back')
    expect(screen.getByText('A is locked at 0.')).toBeInTheDocument()
    stepToEnd()
    expect(document.body.textContent).toMatch(/2 \+ 3 \+ 1 \+ 3 \+ 4 = 13/)
    expect(screen.getAllByRole('row')).toHaveLength(8)
  })

  it('names the method only for students who have found it', () => {
    open('lab')
    expect(document.body.textContent).not.toMatch(/Dijkstra/)
  })

  it('names it once the puzzle is solved', () => {
    saveFinished('dijkstra')
    open('lab')
    expect(screen.getByText(/Dijkstra’s algorithm/)).toBeInTheDocument()
  })

  it('adds a town, joins it up and takes it away', async () => {
    open('lab')
    await click('Add a town')
    expect(within(screen.getByRole('table')).getByText('H')).toBeInTheDocument()
    await click('Build E–H')
    expect(screen.getByRole('slider', { name: 'Toll on E–H' })).toHaveValue('5')
    await click('Remove E–H')
    await click('Remove H')
    expect(within(screen.getByRole('table')).queryByText('H')).not.toBeInTheDocument()
  })

  it('says when a loop pays for ever', () => {
    open('lab')
    fireEvent.change(screen.getByRole('slider', { name: 'Toll on A–B' }), { target: { value: '-3' } })
    expect(screen.getByText('This map has no cheapest route.')).toBeInTheDocument()
  })

  it('shows where the method goes wrong when a road pays', async () => {
    open('lab')
    await click('A road that pays')
    stepToEnd()
    expect(screen.getByText('The method is wrong at D.').parentElement).toHaveTextContent('It locked 4, but the Bellman–Ford method finds 2.')
  })

  it('says when no route reaches the flag', async () => {
    open('lab')
    for (const from of ['D', 'E', 'F']) {
      await userEvent.selectOptions(screen.getByLabelText('From'), from)
      await userEvent.selectOptions(screen.getByLabelText('To'), 'G')
      await click(`Remove ${from}–G`)
    }
    stepToEnd()
    expect(screen.getByText(/No route reaches G/)).toBeInTheDocument()
  })
})

describe('the Truth Map page', () => {
  it('tests a rule, and the method itself once a road pays', async () => {
    open('truth-map')
    expect(screen.getByText('✗ Rule fails')).toBeInTheDocument()
    await userEvent.click(screen.getByText(/Locking the lowest tag/))
    expect(screen.getByText('100%')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('switch'))
    fireEvent.change(screen.getByRole('slider', { name: 'Direct road' }), { target: { value: '2' } })
    fireEvent.change(screen.getByRole('slider', { name: 'Two-road detour' }), { target: { value: '1' } })
    expect(screen.getByText('✗ Rule fails')).toBeInTheDocument()
  })
})
