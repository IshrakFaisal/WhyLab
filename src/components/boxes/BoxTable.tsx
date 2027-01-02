import { formatVolts, type Reading } from '../../lessons/thevenin/readings'
import { formatCurrent } from '../../utils/format'
import { Value } from '../ui/Equation'

interface Props {
  readings: readonly Reading[]
  /** What the student's box gives under the same load, for a last column. */
  yours?: { q: 'V' | 'I'; show: (reading: Reading) => string }
}

/** Recorded readings, one row per load. */
export function BoxTable({ readings, yours }: Props) {
  const head = 'py-1.5 text-right font-semibold'
  return (
    <table className="w-full text-left text-[15px]">
      <caption className="sr-only">Recorded readings, one row per load</caption>
      <thead>
        <tr className="border-b border-muted text-sm text-muted">
          <th scope="col" className="py-1.5 font-semibold">
            Load
          </th>
          <th scope="col" className={head}>
            Current
          </th>
          <th scope="col" className={head}>
            Voltage
          </th>
          {yours && (
            <th scope="col" className={head}>
              Your box
            </th>
          )}
        </tr>
      </thead>
      <tbody>
        {readings.map((reading) => (
          <tr key={reading.load ?? 'none'} className="border-b border-line">
            <th scope="row" className="py-1.5 font-medium">
              {reading.load === null ? 'None' : reading.load === 0 ? 'Wire' : `${reading.load} Ω`}
            </th>
            <td className="py-1.5 text-right">
              <Value q="I">{formatCurrent(reading.current)} A</Value>
            </td>
            <td className="py-1.5 text-right">
              <Value q="V">{formatVolts(reading.voltage)} V</Value>
            </td>
            {yours && (
              <td className="py-1.5 text-right">
                <Value q={yours.q}>{yours.show(reading)}</Value>
              </td>
            )}
          </tr>
        ))}
      </tbody>
    </table>
  )
}
