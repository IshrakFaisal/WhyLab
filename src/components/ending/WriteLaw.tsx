import { useState } from 'react'
import { nounOf } from '../../concepts/concepts'
import { addQuantity, addSign, type Draft, emptyDraft, firstMiss, isComplete, OPERATORS } from '../../lessons/ending/ending'
import { type FormulaId, LAWS } from '../../lessons/ending/laws'
import { formatQuantity } from '../../utils/format'
import { FooterBar } from '../lesson/LessonShell'
import { Button } from '../ui/Button'
import { Note } from '../ui/Note'

const PIECE = 'rounded-lg border border-muted bg-white font-semibold shadow-[0_2px_0_#4b6268] transition-[transform,border-color] hover:border-petrol active:translate-y-0.5 disabled:border-dashed disabled:border-line disabled:bg-transparent disabled:shadow-none motion-reduce:transform-none'

/** The student rebuilds the law from its pieces, and it is checked against measurements. */
export function WriteLaw({ concept, onDone }: { concept: FormulaId; onDone: () => void }) {
  const { target, quantities, cases, found = 'The meter read' } = LAWS[concept]
  const [draft, setDraft] = useState<Draft>(() => emptyDraft(quantities.length))
  const complete = isComplete(draft)
  const miss = complete ? firstMiss(draft, cases) : null
  const right = complete && !miss
  const clear = (part: 'quantities' | 'signs', i: number) => setDraft((now) => ({ ...now, [part]: now[part].map((slot, at) => (at === i ? null : slot)) }))
  const long = quantities.length > 3
  const noun = nounOf(concept)
  const figure = (value: number) => `${formatQuantity(Number(value.toPrecision(3)))} ${target.unit}`.trim()

  return (
    <>
      <p>You have used it all lesson. Now build it from its pieces. Tap a piece to add it. Tap it in the {noun} to take it out.</p>

      <div role="group" aria-label={`Your ${noun}`} className={`plate flex items-center justify-between transition-shadow duration-500 ${right ? 'shadow-[0_0_0_3px_var(--color-ohm)]' : ''}`}>
        <span className={long ? 'text-3xl' : 'text-4xl'}>{target.label}</span>
        <span className={`text-muted ${long ? 'text-2xl' : 'text-3xl'}`}>=</span>
        {draft.quantities.map((symbol, i) => {
          const piece = quantities.find((q) => q.symbol === symbol)
          const sign = draft.signs[i - 1]
          return (
            <span key={i} className="contents">
              {i > 0 && (
                <button
                  type="button"
                  disabled={!sign || right}
                  onClick={() => clear('signs', i - 1)}
                  aria-label={sign ? `Take out ${OPERATORS.find((o) => o.sign === sign)!.name}` : `Sign ${i}, empty`}
                  className={`h-14 rounded-lg text-chalk ${long ? 'w-6 text-2xl' : 'w-9 text-3xl'} ${sign ? '' : 'border-2 border-dashed border-bench-line'}`}
                >
                  {sign && <span className="inline-block animate-pop motion-reduce:animate-none">{sign}</span>}
                </button>
              )}
              <button
                type="button"
                disabled={!piece || right}
                onClick={() => clear('quantities', i)}
                aria-label={piece ? `Take out ${piece.name}` : `Quantity ${i + 1}, empty`}
                className={`h-14 rounded-lg ${long ? 'w-10 text-2xl sm:w-12' : quantities.length > 2 ? 'w-14 text-[2rem]' : 'w-18 text-4xl'} ${piece ? '' : 'border-2 border-dashed border-bench-line'}`}
              >
                {piece && <span className="inline-block animate-pop motion-reduce:animate-none">{piece.label}</span>}
              </button>
            </span>
          )
        })}
      </div>

      <div role="group" aria-label="Pieces" className="space-y-2">
        <div className="grid auto-cols-fr grid-flow-col gap-2">
          {quantities.map(({ symbol, label, name }) => (
            <button key={symbol} type="button" aria-label={name} disabled={draft.quantities.includes(symbol)} onClick={() => setDraft((now) => addQuantity(now, symbol))} className={`${PIECE} group py-1.5`}>
              <span aria-hidden="true" className="block text-3xl leading-tight group-disabled:opacity-25">
                {label}
              </span>
              <span className="text-sm font-medium text-muted">{name}</span>
            </button>
          ))}
        </div>
        <div className="grid grid-cols-4 gap-2">
          {OPERATORS.map(({ sign, name }) => (
            <button key={sign} type="button" aria-label={name} disabled={!draft.signs.includes(null)} onClick={() => setDraft((now) => addSign(now, sign))} className={`${PIECE} min-h-12 text-2xl disabled:text-muted`}>
              {sign}
            </button>
          ))}
        </div>
      </div>

      <Note>
        {right && (
          <p>
            <strong>That’s it.</strong> It fits what you measured. This {noun} has a name.
          </p>
        )}
        {miss && (
          <p>
            <strong>Not yet.</strong> With {miss.at.given}, this gives {miss.gives === null ? 'no answer' : figure(miss.gives)}. {found} {figure(miss.at.result)}. Take out a piece and try another.
          </p>
        )}
      </Note>
      <FooterBar>
        <Button disabled={!right} onClick={onDone}>
          See its name
        </Button>
        {!right && (
          <button type="button" className="min-h-11 px-1 text-[15px] text-muted underline underline-offset-4 hover:text-ink" onClick={onDone}>
            Skip this step
          </button>
        )}
      </FooterBar>
    </>
  )
}
