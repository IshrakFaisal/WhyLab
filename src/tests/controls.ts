import { act, fireEvent, screen, within } from '@testing-library/react'

export const button = (name: RegExp) => screen.getByRole('button', { name })
export const slider = (name: RegExp) => screen.getByRole('slider', { name })
export const press = (target: HTMLElement, key: string, times = 1) => {
  for (let i = 0; i < times; i += 1) fireEvent.keyDown(target, { key })
}
export const pick = (group: RegExp, value: string) => {
  const input = within(screen.getByRole('group', { name: group })).getAllByRole('radio').find((r) => (r as HTMLInputElement).value === value)
  fireEvent.click(input!)
}
export const visit = (hash: string) =>
  act(() => {
    window.location.hash = hash
    window.dispatchEvent(new HashChangeEvent('hashchange'))
  })
