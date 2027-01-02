import { Fragment } from 'react'

interface Row {
  label: string
  /** Drawn end to end, so their lengths add up. */
  parts: readonly number[]
}

const STYLE = {
  A: { text: 'text-amp-ink', shades: ['bg-amp-ink', 'bg-[#6fb0dd]'] },
  V: { text: 'text-volt-ink', shades: ['bg-volt-ink', 'bg-[#c98f2b]', 'bg-[#e6bd6b]'] },
}

interface Props {
  rows: readonly Row[]
  max: number
  unit: keyof typeof STYLE
  format: (value: number) => string
}

/** Quantities drawn as lengths, so adding them is something you can see. */
export function Bars({ rows, max, unit, format }: Props) {
  const { text, shades } = STYLE[unit]
  return (
    <dl className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1.5 text-[15px]">
      {rows.map(({ label, parts }) => (
        <Fragment key={label}>
          <dt className="font-medium">{label}</dt>
          <dd aria-hidden="true" className="flex h-5 gap-0.5 bg-line/60">
            {parts.map((value, i) => (
              <span
                key={i}
                style={{ width: `${(100 * value) / max}%` }}
                className={`transition-[width] duration-200 motion-reduce:transition-none ${shades[i % shades.length]}`}
              />
            ))}
          </dd>
          <dd className={`text-right font-mono font-medium ${text}`}>
            {parts.map(format).join(' + ')} {unit}
          </dd>
        </Fragment>
      ))}
    </dl>
  )
}
