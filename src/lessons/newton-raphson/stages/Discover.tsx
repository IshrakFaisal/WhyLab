import { RoundTable } from '../../../components/curve/RoundTable'
import { LiveStep } from '../../../components/curve/Symbols'
import { FormulaInput } from '../../../components/FormulaInput'
import { Button } from '../../../components/ui/Button'
import { Kind, Note } from '../../../components/ui/Note'
import { type CurveSpec, formulaOf, NEWTONS, ROOT_TWO, type Start } from '../../../simulations/newton-raphson/curves'
import { lineAt, type LineFailure, testLines } from '../../../simulations/newton-raphson/lines'
import { formatReading } from '../../../utils/format'
import { FIRST_LINE, readStep, STEEP_LINE, WHY } from '../lesson'
import type { StageProps } from './StageProps'

const COUNT = testLines().length
const IDEAS = ['x - s', 'x/2 + 1/x']
const SHOWN = 6

export function Discover({ state, dispatch }: StageProps) {
  const { source, verdict, found, readings } = state
  if (found) return <Found source={source} />
  const parsed = readStep(source)
  // Students who skipped the measuring still get lines to compare.
  const rows: readonly Start[] = readings.length ? readings.slice(-SHOWN) : [WHY, FIRST_LINE, STEEP_LINE, { ...FIRST_LINE, start: 1 }]
  return (
    <>
      <p>
        From the guess, the height and the slope, work out where the line lands. It has to be right for <strong>every</strong> curve.
      </p>
      <FormulaInput
        longest={13}
        target={{ symbol: 'next x', name: 'the next guess' }}
        hint="Use x for the guess, f for the height and s for the slope, with + - * / ^ and ( )."
        value={source}
        error={parsed.ok ? null : parsed.error}
        onChange={(value) => dispatch({ type: 'write', source: value })}
        lowerCase
      />
      <div className="flex flex-wrap items-center gap-2">
        <Button disabled={!parsed.ok || verdict !== null} onClick={() => dispatch({ type: 'testFormula' })}>
          Test it on {COUNT} lines
        </Button>
        {IDEAS.filter((idea) => idea !== source).map((idea) => (
          <Button key={idea} variant="quiet" onClick={() => dispatch({ type: 'write', source: idea })}>
            Try {idea}
          </Button>
        ))}
      </div>
      <Note>{verdict && <Counterexample failure={verdict} />}</Note>
      <RoundTable rows={rows} claim={parsed.ok ? parsed.node : undefined} />
    </>
  )
}

const hintFor = ({ kind }: CurveSpec, passed: number) =>
  passed === 0
    ? 'How far does the line travel before it has come all the way down?'
    : kind === NEWTONS.kind
      ? 'Your formula knew the slope of one kind of curve. This is another kind. Use s.'
      : 'Your formula only knew one curve. Let f and s tell it about the others.'

function Counterexample({ failure: { at, line, claim, passed } }: { failure: LineFailure }) {
  return (
    <>
      <p className="font-semibold">{passed ? `It got ${passed} ${passed === 1 ? 'line' : 'lines'} right, then this one broke it.` : 'This line breaks it.'}</p>
      <p className="mt-1">
        On {formulaOf(at.spec)}, from {formatReading(line.x)}, the height is {formatReading(line.height)} and the slope is {formatReading(line.slope)}.{' '}
        {claim.ok ? (
          <>
            Yours says <strong>{formatReading(claim.value)}</strong>. The line lands at <strong>{formatReading(line.next)}</strong>.
          </>
        ) : (
          'Your formula gives no answer there.'
        )}
      </p>
      <p className="mt-1">{hintFor(at.spec, passed)}</p>
    </>
  )
}

function Found({ source }: { source: string }) {
  return (
    <div className="animate-enter space-y-4 motion-reduce:animate-none">
      <p className="text-lg font-semibold">
        <span className="font-mono">{source.trim()}</span> is right for all {COUNT} lines.
      </p>
      <div className="plate">
        <LiveStep line={lineAt(WHY)} />
      </div>
      <p>
        One line of arithmetic, used again and again. It is how {formulaOf(ROOT_TWO)} gave you √2, and it works on curves that no formula can solve.
      </p>
      <p>
        <Kind>Agreement, not yet a proof.</Kind> {COUNT} lines on many curves is a lot, but not every line. Next, see why it has to be this.
      </p>
    </div>
  )
}
