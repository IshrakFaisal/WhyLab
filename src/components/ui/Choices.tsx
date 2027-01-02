import { type ReactNode, useId } from 'react'

interface Props<Value extends string> {
  legend: ReactNode
  hideLegend?: boolean
  options: readonly { value: Value; label: ReactNode }[]
  value: Value | null
  onChange: (value: Value) => void
  disabled?: boolean
  /** Classes for the group of options, such as its grid. */
  layout?: string
}

/** One choice from a few, as large tappable options. Real radio buttons underneath, so arrow keys work. */
export function Choices<Value extends string>({
  legend,
  hideLegend = false,
  options,
  value,
  onChange,
  disabled = false,
  layout = 'grid gap-2',
}: Props<Value>) {
  const name = useId()
  return (
    <fieldset disabled={disabled} className="min-w-0">
      <legend className={hideLegend ? 'sr-only' : 'mb-2 font-bold'}>{legend}</legend>
      <div className={layout}>
        {options.map((option) => (
          <label
            key={option.value}
            className="flex min-h-11 cursor-pointer items-center justify-center rounded-lg border border-muted bg-white px-3 py-2 text-center font-semibold transition-colors has-checked:border-petrol has-checked:bg-petrol has-checked:text-white has-checked:**:text-white has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-holds has-enabled:not-has-checked:hover:border-petrol has-enabled:not-has-checked:hover:bg-petrol/8 has-disabled:cursor-default not-has-checked:has-disabled:border-line not-has-checked:has-disabled:bg-transparent not-has-checked:has-disabled:text-muted"
          >
            <input
              type="radio"
              name={name}
              value={option.value}
              checked={value === option.value}
              onChange={() => onChange(option.value)}
              className="sr-only"
            />
            <span>{option.label}</span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}
