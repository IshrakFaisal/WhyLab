import { type CSSProperties, useId } from 'react'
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
  disabled?: boolean
}

export function ValueSlider({ label, unit, unitName, min, max, step, value, onChange, disabled = false }: Props) {
  const id = useId()
  return (
    <div>
      <div className="flex items-baseline justify-between gap-3">
        <label htmlFor={id} className="font-medium">
          {label}
        </label>
        <output htmlFor={id} className="font-mono text-lg font-semibold whitespace-nowrap tabular-nums">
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
        disabled={disabled}
        onChange={(event) => onChange(Number(event.target.value))}
        aria-valuetext={`${formatQuantity(value)} ${unitName}`}
        style={{ '--share': (value - min) / (max - min) } as CSSProperties}
        className="brass-slider"
      />
      <div aria-hidden="true" className="-mt-1 flex justify-between text-sm text-muted">
        <span>
          {formatQuantity(min)} {unit}
        </span>
        <span>
          {formatQuantity(max)} {unit}
        </span>
      </div>
    </div>
  )
}
