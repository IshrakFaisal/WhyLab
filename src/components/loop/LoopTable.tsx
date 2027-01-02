import type { ReactNode } from 'react'
import { formatVolts, type Reading } from '../../lessons/kvl/readings'
import { Volts } from './Symbols'

/** Recorded voltages, one row per circuit. `total` adds a last column worked out from each reading. */
export function LoopTable({ readings, total }: { readings: readonly Reading[]; total?: (reading: Reading) => ReactNode }) {
  const head = 'py-1.5 text-right font-semibold'
  const cell = 'py-1.5 text-right font-mono font-medium'
  return (
    <table className="w-full text-left text-[15px]">
      <caption className="sr-only">Recorded voltages, one row per circuit</caption>
      <thead>
        <tr className="border-b border-muted text-sm text-muted">
          <th scope="col" className="py-1.5 font-semibold">
            Coils (Ω)
          </th>
          <th scope="col" className={head}>
            <Volts />
            <span className="sr-only"> battery</span>
          </th>
          {([1, 2, 3] as const).map((coil) => (
            <th key={coil} scope="col" className={head}>
              <Volts coil={coil} />
            </th>
          ))}
          {total && (
            <th scope="col" className={head}>
              Total
            </th>
          )}
        </tr>
      </thead>
      <tbody>
        {readings.map((reading) => (
          <tr key={`${reading.supply}-${reading.coils.join()}`} className="border-b border-line">
            <th scope="row" className="py-1.5 font-medium whitespace-nowrap">
              {reading.coils.join(', ')}
            </th>
            {[reading.supply, ...reading.drops].map((volts, i) => (
              <td key={i} className={`${cell} text-volt-ink`}>
                {formatVolts(volts)}
              </td>
            ))}
            {total && <td className={cell}>{total(reading)}</td>}
          </tr>
        ))}
      </tbody>
    </table>
  )
}
