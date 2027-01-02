import { fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it } from 'vitest'
import { App } from '../../App'
import { CONCEPTS } from '../../concepts/concepts'
import { button, slider, visit } from '../../tests/controls'
import { WAYS } from './ways'

const set = (name: RegExp, value: number) => fireEvent.change(slider(name), { target: { value: String(value) } })

beforeEach(() => {
  localStorage.clear()
  window.location.hash = ''
})

describe('a second way', () => {
  it.each(CONCEPTS.map(({ id, title, law }) => ({ id, title, law })))('takes a student from the puzzle to $law', async ({ id, title, law }) => {
    const user = userEvent.setup()
    const way = WAYS[id]
    const lawWords = new RegExp(law.replace("'", '.'), 'i')
    window.location.hash = `#/${id}/second-way`
    render(<App />)
    expect(document.title).toBe(`${way.title} | WhyLab`)
    expect(button(/try it yourself/i)).toBeDisabled()
    await user.click(screen.getByLabelText(way.wonder.options[0]!))
    await user.click(button(/try it yourself/i))
    expect(screen.getByRole('heading', { name: way.titles[1] })).toHaveFocus()
    await user.click(button(/skip this step/i))

    for (const [i, { scene }] of way.jobs.entries()) {
      expect(screen.queryByText(/^Right\./)).not.toBeInTheDocument()
      await user.click(button(/check my prediction/i))
      expect(screen.getByText(/too low/i)).toBeInTheDocument()
      set(new RegExp(way.result.name), way.result.of(scene))
      await user.click(button(/check my prediction/i))
      expect(screen.getByText('Right.')).toBeInTheDocument()
      if (i < way.jobs.length - 1) await user.click(button(/next prediction/i))
    }
    await user.click(button(/find the rule/i))
    expect(document.body.textContent).not.toMatch(lawWords)

    const rules = screen.getByRole('group', { name: 'The rule' })
    const wrong = way.claims.findIndex((claim) => way.cases.some((s) => Math.abs(claim.predict(s) - way.result.of(s)) > 1e-6))
    const right = way.claims.findIndex((claim) => way.cases.every((s) => Math.abs(claim.predict(s) - way.result.of(s)) < 1e-6))
    await user.click(within(rules).getByLabelText(way.claims[wrong]!.text))
    expect(screen.getByText('It fails here.')).toBeInTheDocument()
    expect(document.body.textContent).not.toMatch(lawWords)
    await user.click(within(rules).getByLabelText(way.claims[right]!.text))
    expect(screen.getByText(`It fits all ${way.cases.length}.`)).toBeInTheDocument()
    expect(document.body.textContent).toMatch(lawWords)
    expect(screen.getByRole('link', { name: `Open “${title}”` })).toHaveAttribute('href', `#/${id}`)

    visit('')
    expect(screen.getByRole('link', { name: new RegExp(title) })).toHaveTextContent(`Solved: ${law}`)
    expect(screen.getByRole('link', { name: /Second way: .*done/ })).toHaveAttribute('href', `#/${id}/second-way`)
  })

  it('remembers its step while the student looks at another page', async () => {
    const user = userEvent.setup()
    window.location.hash = '#/kcl/second-way'
    render(<App />)
    await user.click(screen.getByLabelText('3 A'))
    await user.click(button(/try it yourself/i))
    set(/right trip/i, 2)
    visit('#/kcl/lab')
    visit('#/kcl/second-way')
    expect(screen.getByRole('heading', { name: 'Send them round' })).toBeInTheDocument()
    expect(slider(/right trip/i)).toHaveValue('2')
  })

  it('does not give a prediction away in words', () => {
    window.location.hash = '#/kvl/second-way'
    render(<App />)
    fireEvent.click(button(/skip this step/i))
    fireEvent.click(button(/skip this step/i))
    expect(screen.getByRole('img', { name: 'Cup 3, 5 ohms: heat not shown' })).toBeInTheDocument()
    expect(screen.getByRole('img', { name: /The cups got 240, 180, an unknown amount/ })).toBeInTheDocument()
    expect(document.body.innerHTML).not.toMatch(/300 (J|joules)/)
  })
})
