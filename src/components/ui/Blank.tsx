import { useId } from 'react'

/** A gap in a sentence, filled from a fixed list of choices. */
export function Blank<Value extends string>({ name, value, options, onChange }: { name: string; value: Value | null; options: readonly { value: Value; label: string }[]; onChange: (value: Value) => void }) {
  const id = useId()
  return (
    <>
      <label htmlFor={id} className="sr-only">
        {name}
      </label>
      <select
        id={id}
        value={value ?? ''}
        onChange={(event) => onChange(event.target.value as Value)}
        className="min-h-11 w-full rounded-lg border-2 border-petrol bg-page px-2 text-[17px] font-bold text-petrol"
      >
        <option value="" disabled>
          choose…
        </option>
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </>
  )
}
