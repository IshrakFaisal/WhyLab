import { Bars } from '../../../components/graphs/Bars'
import { LoopTable } from '../../../components/loop/LoopTable'
import { LiveLoop } from '../../../components/loop/Symbols'
import { Button } from '../../../components/ui/Button'
import { Choices } from '../../../components/ui/Choices'
import { Note } from '../../../components/ui/Note'
import { readLoop } from '../../../simulations/kvl/loop'
import { firstImbalance, formatChange, formatVolts, totalOf } from '../readings'
import type { StageProps } from './StageProps'

const PARTS = ['Battery', 'Coil 1', 'Coil 2', 'Coil 3']
const SIGNS = [
  { value: '1', label: '+ rise' },
  { value: '-1', label: '− drop' },
]

export function Discover({ state, dispatch }: StageProps) {
  if (state.balanced) return <Found state={state} dispatch={dispatch} />
  const { readings, signs } = state
  const complete = signs.every((sign) => sign !== 0)
  const failing = complete ? firstImbalance(signs, readings) : null
  const off = failing && totalOf(signs, failing)
  return (
    <>
      <p>
        Walk once round the loop. Does each part take you up or down? The drawing follows your choices, and its two ends
        are the <strong>same point</strong>.
      </p>
      <div className="space-y-2">
        {PARTS.map((name, part) => (
          <div key={name} className="grid grid-cols-[4rem_minmax(0,1fr)] items-center gap-2">
            <span aria-hidden="true" className="font-medium">
              {name}
            </span>
            <Choices
              legend={name}
              hideLegend
              layout="grid grid-cols-2 gap-1.5"
              options={SIGNS}
              value={signs[part] ? String(signs[part]) : null}
              onChange={(value) => dispatch({ type: 'sign', part, sign: value === '1' ? 1 : -1 })}
            />
          </div>
        ))}
      </div>
      <Note>
        {failing && off !== null && (
          <p>
            Not yet. With {failing.coils.join(', ')} Ω you are back where you started, but {formatVolts(Math.abs(off))}&nbsp;V{' '}
            {off > 0 ? 'too high' : 'too low'}. One point can’t have two voltages.
          </p>
        )}
      </Note>
      <LoopTable readings={readings} total={(reading) => (complete ? formatChange(totalOf(signs, reading)) : '–')} />
    </>
  )
}

function Found({ state, dispatch }: StageProps) {
  const { supply, drops } = readLoop(state.bench)
  const against = state.signs[0] === -1
  const changes = [supply, ...drops].map((volts, i) => formatChange(state.signs[i]! * volts))
  return (
    <>
      <p>
        Level again in all {state.readings.length} circuits. Whatever you climb in the battery, you come down in the
        coils.
      </p>
      <div className="animate-enter plate motion-reduce:animate-none">
        <LiveLoop supply={supply} drops={drops} />
      </div>
      <Bars
        unit="V"
        max={12}
        format={(volts) => String(Number(volts.toFixed(2)))}
        rows={[
          { label: 'Up', parts: [supply] },
          { label: 'Down', parts: drops },
        ]}
      />
      <div className="space-y-2">
        <p>
          Walking {against ? 'the other way' : 'this way'}: <span className="font-mono font-medium text-volt-ink">{changes.join(' ')}</span> = 0
        </p>
        <Button variant="quiet" onClick={() => dispatch({ type: 'turnRound' })}>
          Walk the other way
        </Button>
      </div>
      <p>
        This is <strong>Kirchhoff's voltage law</strong>, published with his current law in 1845. Around any closed loop,
        the rises and drops add up to zero.
      </p>
      <p className="text-sm text-muted">
        It follows from conservation of energy, as long as no changing magnetic field passes through the loop. This bench
        is programmed to obey it, so it illustrates the law rather than proving it. Meters round to 0.01 V, so a sum can
        look that far out.
      </p>
    </>
  )
}
