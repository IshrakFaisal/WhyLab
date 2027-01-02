import type { ReactNode } from 'react'
import type { Reading } from '../../lessons/kcl/readings'
import { formatCurrent } from '../../utils/format'
import { Current } from './Symbols'

interface Props {
  readings: readonly Reading[]
  /** Last column: the return meter, or something worked out from each reading. */
  last: { heading: ReactNode; value: (reading: Reading) => ReactNode }
}

export function ForkTable({ readings, last }: Props) {
  const head = 'py-1.5 text-right font-semibold'
  const cell = 'py-1.5 text-right font-mono font-medium text-amp-ink'
  return (
    <table className="w-full text-left text-[15px]">
      <caption className="sr-only">Recorded currents in amperes, one row per pair of coils</caption>
      <thead>
        <tr className="border-b border-muted text-sm text-muted">
          <th scope="col" className="py-1.5 font-semibold">
            Coils (Ω)
          </th>
          <th scope="col" className={head}>
            <Current />
            <span className="sr-only"> main</span>
          </th>
          <th scope="col" className={head}>
            <Current branch={1} />
          </th>
          <th scope="col" className={head}>
            <Current branch={2} />
          </th>
          <th scope="col" className={head}>
            {last.heading}
          </th>
        </tr>
      </thead>
      <tbody>
        {readings.map((reading) => (
          <tr key={`${reading.firstOhms}-${reading.secondOhms}`} className="border-b border-line">
            <th scope="row" className="py-1.5 font-medium">
              {reading.firstOhms} and {reading.secondOhms}
            </th>
            <td className={cell}>{formatCurrent(reading.main)}</td>
            <td className={cell}>{formatCurrent(reading.first)}</td>
            <td className={cell}>{formatCurrent(reading.second)}</td>
            <td className="py-1.5 text-right font-mono font-medium">{last.value(reading)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}
