interface Props {
  value: string
  error: string | null
  onChange: (value: string) => void
}

export function FormulaInput({ value, error, onChange }: Props) {
  return (
    <div>
      <label htmlFor="formula" className="text-lg font-semibold">
        Your formula for voltage
      </label>
      <div className="mt-2 flex items-center gap-3 font-mono text-2xl">
        <span aria-hidden="true" className="shrink-0">
          V&nbsp;=
        </span>
        <input
          id="formula"
          type="text"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          aria-invalid={error !== null}
          aria-describedby="formula-message"
          autoCapitalize="characters"
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          className="h-13 w-full min-w-0 rounded-md border-2 border-muted bg-white px-3 aria-invalid:border-fails-ink"
        />
      </div>
      <p
        id="formula-message"
        aria-live="polite"
        className={`mt-2 min-h-12 ${error ? 'font-medium text-fails-ink' : 'text-muted'}`}
      >
        {error ?? 'Use I (current), R (resistance), numbers, + - * / ^ and ( ).'}
      </p>
    </div>
  )
}
