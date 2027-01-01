import type { Comparison } from '../engine/truth-map/truth-map'
import { formatErrorPercent, formatQuantity } from '../utils/format'

export type Prediction = { value: number; comparison: Comparison } | { problem: string }

interface Props {
  resistance: number
  current: number
  modelVoltage: number
  prediction: Prediction
  tolerance: number
}

export function PointResult({ resistance, current, modelVoltage, prediction, tolerance }: Props) {
  const calculated = 'comparison' in prediction
  // The fixed shape stops the page from jumping while a slider is dragged.
  return (
    <div role="status" aria-label="Selected point" aria-atomic="true" className="min-h-36 sm:col-start-2 sm:row-start-2">
      <p>
        At {formatQuantity(resistance)} Ω and {formatQuantity(current)} A
      </p>
      {calculated ? (
        <Verdict holds={prediction.comparison.holds} />
      ) : (
        <p className="font-semibold text-fails-ink">No result: {prediction.problem}.</p>
      )}
      <dl className="mt-2 grid grid-cols-3 gap-x-3">
        <Value label="Your formula">{calculated ? `${formatQuantity(prediction.value)} V` : '–'}</Value>
        <Value label="Model">{formatQuantity(modelVoltage)} V</Value>
        <Value label="Difference">
          {calculated ? (
            <>
              {formatQuantity(prediction.comparison.difference)} V{' '}
              <span className="block text-base">({formatErrorPercent(prediction.comparison, tolerance)})</span>
            </>
          ) : (
            '–'
          )}
        </Value>
      </dl>
    </div>
  )
}

function Verdict({ holds }: { holds: boolean }) {
  return (
    <p className={`text-2xl font-semibold ${holds ? 'text-holds-ink' : 'text-fails-ink'}`}>
      {holds ? '✓ Formula holds' : '✗ Formula fails'}
    </p>
  )
}

function Value({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-sm text-muted">{label}</dt>
      <dd className="font-mono text-lg wrap-break-word tabular-nums">{children}</dd>
    </div>
  )
}
