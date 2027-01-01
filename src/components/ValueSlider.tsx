import { useId } from 'react'
import { formatQuantity } from '../utils/format'

interface Props {
  label: string
  unit: string
  unitName: string
  min: number
  max: number
  step: number
  value: number
  onChange: (value: number) => void
}

export function ValueSlider({ label, unit, unitName, min, max, step, value, onChange }: Props) {
  const id = useId()
  return (
    <div>
      <div className="flex items-baseline justify-between gap-3">
        <label htmlFor={id} className="font-medium">
          {label}
        </label>
        <output htmlFor={id} className="font-mono text-lg tabular-nums">
          {formatQuantity(value)} {unit}
        </output>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
        aria-valuetext={`${formatQuantity(value)} ${unitName}`}
        className="h-11 w-full cursor-pointer accent-holds focus-visible:-outline-offset-4"
      />
      <div aria-hidden="true" className="-mt-1 flex justify-between text-sm text-muted">
        <span>
          {min} {unit}
        </span>
        <span>
          {max} {unit}
        </span>
      </div>
    </div>
  )
}
