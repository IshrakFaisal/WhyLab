import { useState } from 'react'
import { Button } from '../../../components/ui/Button'
import { Choices } from '../../../components/ui/Choices'
import { LiveLaw, Sym, Value } from '../../../components/ui/Equation'
import { Note } from '../../../components/ui/Note'
import { ReadingsTable } from '../../../components/ui/ReadingsTable'
import { readBench } from '../../../simulations/ohms-law/bench'
import { formatCurrent, formatQuantity } from '../../../utils/format'
import { type Combination, combine, seriesByLength } from '../readings'
import type { StageProps } from './StageProps'

const SIGN: Record<Combination, string> = { '+': '+', '-': '−', '*': '×', '/': '÷' }
const OPERATORS = Object.keys(SIGN) as Combination[]

export function Discover({ state, dispatch }: StageProps) {
  return state.ratioFound ? <BuildRule state={state} dispatch={dispatch} /> : <FindRatio state={state} dispatch={dispatch} />
}

function FindRatio({ state, dispatch }: StageProps) {
  const { readings, combination } = state
  return (
    <>
      <p>
        Each straight line hides a number that never changes. Combine voltage <Sym q="V" /> and current <Sym q="I" /> to
        find it.
      </p>
      <Choices
        legend="Combine V and I by:"
        layout="grid grid-cols-4 gap-2"
        options={OPERATORS.map((operator) => ({
          value: operator,
          label: (
            <span aria-label={`V ${SIGN[operator]} I`}>
              <Sym q="V" /> {SIGN[operator]} <Sym q="I" />
            </span>
          ),
        }))}
        value={combination}
        onChange={(operator) => dispatch({ type: 'combine', operator })}
      />
      <Note>{combination && <p>Not that one. The result changes from row to row, even on the same coil.</p>}</Note>
      <ReadingsTable
        series={seriesByLength(readings)}
        extra={
          combination
            ? { heading: `V ${SIGN[combination]} I`, value: (r) => formatQuantity(combine(combination, r)) }
            : undefined
        }
      />
    </>
  )
}

const QUANTITIES = [
  { value: 'I', label: <Sym q="I" /> },
  { value: 'R', label: <Sym q="R" /> },
] as const

function BuildRule({ state, dispatch }: StageProps) {
  const { readings, rule, bench } = state
  const [left, setLeft] = useState<'I' | 'R' | null>(null)
  const [operator, setOperator] = useState<Combination | null>(null)
  const [right, setRight] = useState<'I' | 'R' | null>(null)
  const draft = left && operator && right ? `${left}${operator}${right}` : null
  const live = readBench(bench)
  const series = seriesByLength(readings)

  if (rule?.mismatch === null) {
    return (
      <>
        <p>Your rule matches all {readings.length} readings. Change the bench and watch it keep up.</p>
        <div className="animate-enter plate motion-reduce:animate-none">
          <LiveLaw
            voltage={live.voltage.toFixed(1)}
            current={formatCurrent(live.current)}
            resistance={formatQuantity(live.resistance)}
          />
        </div>
        <p>
          You have rediscovered <strong>Ohm's law</strong>, which Georg Ohm published in 1827 after measuring wires of
          different lengths.
        </p>
        <p className="text-sm text-muted">
          It is an empirical law: a pattern found by measuring materials, not something proved from mathematics alone.
          This bench is programmed to follow it, so it illustrates the law rather than proving it.
        </p>
      </>
    )
  }

  return (
    <>
      <div className="animate-enter space-y-3 motion-reduce:animate-none">
        <p>
          That's it. <Sym q="V" /> ÷ <Sym q="I" /> stays the same for each coil
          {series.length === 2 && (
            <>
              : <Value q="R">{formatQuantity(combine('/', series[0]!.readings[0]!))}</Value> at {series[0]!.length} cm
              and <Value q="R">{formatQuantity(combine('/', series[1]!.readings[0]!))}</Value> at {series[1]!.length} cm
            </>
          )}
          .
        </p>
        <p>
          It tells you how many volts you need for each ampere. That is the coil's <strong>resistance</strong>,{' '}
          <Sym q="R" />, in ohms (Ω). This coil has 1 Ω in every centimetre.
        </p>
      </div>
      <fieldset>
        <legend className="mb-3 font-semibold">Now write a rule that predicts the voltage.</legend>
        <div className="flex items-center gap-2.5">
          <span className="text-3xl whitespace-nowrap">
            <Sym q="V" /> =
          </span>
          <Choices legend="First quantity" hideLegend layout="grid w-13 gap-2 text-2xl [&>label]:min-h-13" options={QUANTITIES} value={left} onChange={setLeft} />
          <Choices
            legend="Operation"
            hideLegend
            layout="grid w-28 grid-cols-2 gap-2 text-xl [&>label]:min-h-13"
            options={OPERATORS.map((value) => ({ value, label: SIGN[value] }))}
            value={operator}
            onChange={setOperator}
          />
          <Choices legend="Second quantity" hideLegend layout="grid w-13 gap-2 text-2xl [&>label]:min-h-13" options={QUANTITIES} value={right} onChange={setRight} />
        </div>
      </fieldset>
      <Button disabled={!draft} onClick={() => draft && dispatch({ type: 'testRule', rule: draft })}>
        Test it on my {readings.length} readings
      </Button>
      <Note>
        {rule?.mismatch && (
          <p>
            That rule fails at {formatCurrent(rule.mismatch.reading.current)} A through{' '}
            {rule.mismatch.reading.length} Ω.{' '}
            {rule.mismatch.predicted === null ? (
              'It gives no answer there.'
            ) : (
              <>
                It predicts {formatQuantity(rule.mismatch.predicted)} V, but you measured{' '}
                {rule.mismatch.reading.voltage.toFixed(1)} V.
              </>
            )}
          </p>
        )}
      </Note>
      <ReadingsTable series={series} extra={{ heading: 'V ÷ I', value: (r) => `${formatQuantity(combine('/', r))} Ω` }} />
    </>
  )
}
