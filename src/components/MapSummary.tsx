import type { TruthMap } from '../engine/truth-map/truth-map'
import { formatShare } from '../utils/format'

interface Props {
  map: TruthMap
  /** Leave out when values must match exactly. */
  tolerancePercent?: number
}

export function MapSummary({ map, tolerancePercent }: Props) {
  const agreesEverywhere = map.holds === map.total
  return (
    <div className="sm:col-start-1 sm:row-start-2">
      <p aria-live="polite" className="flex flex-wrap items-baseline gap-x-3">
        <strong className="text-4xl font-semibold tabular-nums">{formatShare(map.holds, map.total)}</strong>
        <span>
          Holds at {map.holds.toLocaleString('en-US')} of {map.total.toLocaleString('en-US')} tested points.{' '}
          {agreesEverywhere && 'That is strong agreement, not a proof.'}
        </span>
      </p>
      <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm">
        <LegendItem swatch="bg-holds">{tolerancePercent === undefined ? 'Holds' : `Holds (within ${tolerancePercent}%)`}</LegendItem>
        <LegendItem swatch="hatch-fails">Fails</LegendItem>
        {map.undefinedCount > 0 && (
          <LegendItem swatch="stripe-undefined">
            {map.undefinedCount.toLocaleString('en-US')} points could not be calculated, so they don't count as holding
          </LegendItem>
        )}
      </ul>
    </div>
  )
}

function LegendItem({ swatch, children }: { swatch: string; children: React.ReactNode }) {
  return (
    <li className="flex items-center gap-2">
      <span aria-hidden="true" className={`size-4 shrink-0 border border-muted ${swatch}`} />
      <span>{children}</span>
    </li>
  )
}
