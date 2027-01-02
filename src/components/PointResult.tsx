import type { Comparison } from '../engine/truth-map/truth-map'
import { formatErrorPercent, formatQuantity } from '../utils/format'

export type Prediction = { value: number; comparison: Comparison } | { problem: string }

interface Props {
  /** Describes the point, such as "10 Ω and 1 A". */
  conditions: string
  unit: string
  actual: number
  prediction: Prediction
  tolerance: number
  /** What the student wrote or chose. */
  claim?: 'formula' | 'rule'
  /** Names the claim's figure. "Your formula" or "Your rule" if left out. */
  claimed?: string
  /** Names the trusted figure. */
  reference?: string
}

export function PointResult({ conditions, unit, actual, prediction, tolerance, claim = 'formula', claimed = `Your ${claim}`, reference = 'Model' }: Props) {
  const calculated = 'comparison' in prediction
  // The fixed shape stops the page from jumping while a slider is dragged.
  return (
    <div role="status" aria-label="Selected point" aria-atomic="true" className="min-h-36 sm:col-start-2 sm:row-start-2">
      <p>At {conditions}</p>
      {calculated ? (
        <Verdict claim={claim} holds={prediction.comparison.holds} />
      ) : (
        <p className="font-semibold text-fails-ink">No result: {prediction.problem}.</p>
      )}
      <dl className="mt-2 grid grid-cols-3 gap-x-3">
        <Value label={claimed}>{calculated ? `${formatQuantity(prediction.value)} ${unit}` : '–'}</Value>
        <Value label={reference}>{Number.isNaN(actual) ? '–' : `${formatQuantity(actual)} ${unit}`}</Value>
        <Value label="Difference">
          {calculated ? (
            <>
              {formatQuantity(prediction.comparison.difference)} {unit}{' '}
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

function Verdict({ claim, holds }: { claim: 'formula' | 'rule'; holds: boolean }) {
  return (
    <p className={`text-2xl font-semibold ${holds ? 'text-holds-ink' : 'text-fails-ink'}`}>
      {holds ? '✓' : '✗'} {claim === 'formula' ? 'Formula' : 'Rule'} {holds ? 'holds' : 'fails'}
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
