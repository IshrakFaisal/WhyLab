import type { ReactNode } from 'react'
import type { Reading, Series } from '../../lessons/ohms-law/readings'
import { formatCurrent } from '../../utils/format'
import { Value } from './Equation'

interface Props {
  series: readonly Series[]
  /** An extra column worked out from each reading. */
  extra?: { heading: ReactNode; value: (reading: Reading) => ReactNode }
}

export function ReadingsTable({ series, extra }: Props) {
  return (
    <table className="w-full text-left text-[15px]">
      <caption className="sr-only">Recorded readings, grouped by coil length</caption>
      <thead>
        <tr className="border-b border-muted text-sm text-muted">
          <th scope="col" className="py-1.5 font-semibold">
            Voltage
          </th>
          <th scope="col" className="py-1.5 font-semibold">
            Current
          </th>
          {extra && (
            <th scope="col" className="py-1.5 text-right font-semibold">
              {extra.heading}
            </th>
          )}
        </tr>
      </thead>
      {series.map(({ length, material, readings }) => (
        <tbody key={`${length}-${material}`}>
          <tr>
            <th scope="rowgroup" colSpan={extra ? 3 : 2} className="pt-2.5 pb-0.5 text-sm font-semibold">
              {length} cm coil{material === 'tungsten' && ', tungsten'}
            </th>
          </tr>
          {readings.map((reading) => (
            <tr key={reading.voltage} className="border-b border-line">
              <td className="py-1">
                <Value q="V">{reading.voltage.toFixed(1)} V</Value>
              </td>
              <td className="py-1">
                <Value q="I">{formatCurrent(reading.current)} A</Value>
              </td>
              {extra && <td className="py-1 text-right font-mono font-medium">{extra.value(reading)}</td>}
            </tr>
          ))}
        </tbody>
      ))}
    </table>
  )
}
