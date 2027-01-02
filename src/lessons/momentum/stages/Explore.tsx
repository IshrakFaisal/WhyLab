import { Goal } from '../../../components/ui/Goal'
import { Note } from '../../../components/ui/Note'
import { collide } from '../../../engine/mechanics/collision'
import { formatReading } from '../../../utils/format'
import type { StageProps } from './StageProps'

export function Explore({ state: { crash, phase, met } }: StageProps) {
  const after = collide(crash)
  return (
    <>
      <p>
        Change the masses and the bounciness, then launch. At bounciness 0 the carts stick. At 1 they spring apart as fast as they met.
      </p>
      <p className="text-[15px] text-muted">A minus sign means moving left.</p>
      <ul className="space-y-3">
        <Goal done={met[0]!}>Make cart 1 stop dead.</Goal>
        <Goal done={met[1]!}>Make cart 1 bounce backwards.</Goal>
        <Goal done={met[2]!}>Make cart 2 leave faster than cart 1 came in.</Goal>
      </ul>
      <Note>
        {phase === 'done' && (
          <p>
            Cart 1 went from {formatReading(crash.v1)} to <strong>{formatReading(after.v1)} m/s</strong>. Cart 2 went from {formatReading(crash.v2)} to{' '}
            <strong>{formatReading(after.v2)} m/s</strong>.{met.every(Boolean) && ' Speeds can do almost anything. So what, if anything, is fixed?'}
          </p>
        )}
      </Note>
    </>
  )
}
