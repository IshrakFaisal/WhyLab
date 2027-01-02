interface Props {
  target: { symbol: string; name: string }
  hint: string
  value: string
  error: string | null
  onChange: (value: string) => void
  /** The variables are small letters, so phones should not capitalise them. */
  lowerCase?: boolean
  /** Characters to leave room for. Long formulas get smaller text, and their own line if they need it. */
  longest?: number
}

export function FormulaInput({ target, hint, value, error, onChange, lowerCase = false, longest = 0 }: Props) {
  return (
    <div>
      <label htmlFor="formula" className="text-lg font-semibold">
        Your formula for {target.name}
      </label>
      <div className={`mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 font-mono ${longest > 12 ? 'text-lg' : 'text-2xl'}`}>
        <span aria-hidden="true" className="shrink-0">
          {target.symbol}&nbsp;=
        </span>
        <input
          id="formula"
          type="text"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          aria-invalid={error !== null}
          aria-describedby="formula-message"
          autoCapitalize={lowerCase ? 'none' : 'characters'}
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          style={{ flexBasis: `${longest > 12 ? longest + 3.5 : 6}ch` }}
          className="h-13 min-w-0 flex-1 rounded-md border-2 border-muted bg-white px-3 aria-invalid:border-fails-ink"
        />
      </div>
      <p
        id="formula-message"
        aria-live="polite"
        className={`mt-2 min-h-12 ${error ? 'font-medium text-fails-ink' : 'text-muted'}`}
      >
        {error ?? hint}
      </p>
    </div>
  )
}
