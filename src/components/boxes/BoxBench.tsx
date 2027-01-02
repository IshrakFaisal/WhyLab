import { useState } from 'react'
import { useMediaQuery, useReducedMotion } from '../../hooks/useMediaQuery'
import type { Unlocked } from '../../lessons/thevenin/lesson'
import { type BoxSettings, connected } from '../../lessons/thevenin/readings'
import { LOAD } from '../../simulations/thevenin/box'
import { WireKey } from '../bench/Bench'
import { InsideWire } from '../bench/InsideWire'
import { MotionButton, Stage } from '../bench/Stage'
import { BoxModule, type BoxView, type BuildChanges, readBox } from './BoxModule'
import { TALL_MODULE, WIDE_MODULE } from './layout'

interface Props {
  settings: BoxSettings
  onChange: (changes: Partial<BoxSettings>) => void
  onBuild?: (changes: BuildChanges) => void
  unlocked: Unlocked
  boxes: readonly BoxView[]
  /** The meters show nothing until the student has tested an answer. */
  blind?: boolean
  /** Every source is off: a battery becomes plain wire and a steady source a gap. The meters read resistance. */
  batteryOut?: boolean
  hints?: boolean
  /** Loads the contacts can reach. From 0, a load can be plain wire. */
  range?: typeof LOAD
}

/** Up to three boxes, each with its own meters. They always share the same load, so they can be compared. */
export function BoxBench({ settings, onChange, onBuild, unlocked, boxes, blind = false, batteryOut = false, hints = false, range = LOAD }: Props) {
  const layout = useMediaQuery('(max-width: 767px)') ? TALL_MODULE : WIDE_MODULE
  const reducedMotion = useReducedMotion()
  const [paused, setPaused] = useState(false)
  const { width, height, gap, action, strip, load, bottom } = layout
  const running = !paused && !reducedMotion
  // A box on its own leaves room to look inside its load. Nichrome wire, 1 Ω for each centimetre.
  const single = boxes.length === 1 ? boxes[0]! : null
  const through = single && !batteryOut ? readBox(single.contents, connected(settings)) : { voltage: 0, current: 0 }
  const count = ['A box with a load', 'Two boxes, each with the same load', 'Three boxes, each with the same load'][boxes.length - 1]!

  return (
    <Stage
      layout={{ width, height: single ? strip.y + strip.height + 4 : boxes.length * (height + gap) - gap, strip, topWire: 0, rightWire: width, action }}
      label={count}
      canvas={
        single && (
          <InsideWire
            current={through.current}
            voltsPerCm={settings.load > 0 && settings.closed ? through.voltage / settings.load : 0}
            focus={null}
            running={running}
            plain={settings.load === 0}
          />
        )
      }
      action={!reducedMotion && <MotionButton paused={paused} onToggle={() => setPaused(!paused)} />}
      caption={
        single ? (
          <WireKey />
        ) : unlocked.load || unlocked.closed ? (
          <span>{boxes.length === 2 ? 'The two loads and the two switches move together' : 'The loads and the switches move together'}</span>
        ) : undefined
      }
    >
      {single && (
        <>
          <path
            d={`M${load.x - 6} ${bottom + load.radius}L${strip.x + 10} ${strip.y}H${strip.x + strip.width - 10}L${load.x + 18} ${bottom + load.radius}Z`}
            className="fill-chalk"
            opacity={0.05}
          />
          <rect {...strip} rx={12} className="fill-bench-raised stroke-bench-line" strokeWidth={2} />
        </>
      )}
      {boxes.map((view, i) => (
        <g key={i} transform={`translate(0 ${i * (height + gap)})`}>
          <BoxModule
            layout={layout}
            view={view}
            settings={settings}
            onLoad={unlocked.load ? (load) => onChange({ load }) : undefined}
            onToggle={unlocked.closed ? () => onChange({ closed: !settings.closed }) : undefined}
            onBuild={unlocked.build && view.editable ? onBuild : undefined}
            range={range}
            blind={blind}
            batteryOut={batteryOut}
            running={running}
            instant={reducedMotion}
            hints={hints}
          />
        </g>
      ))}
    </Stage>
  )
}
