import { useState } from 'react'
import { useMediaQuery, useReducedMotion } from '../../hooks/useMediaQuery'
import { useSmoothed } from '../../hooks/useSmoothed'
import { CELL_VOLTAGE, MAX_CELLS, readBench } from '../../simulations/ohms-law/bench'
import { CellStack } from './CellStack'
import { ChargeFlow } from './ChargeFlow'
import { CoilGraphic } from './CoilGraphic'
import { type BenchLayout, glowAt, stackTop, TALL, WIDE } from './geometry'
import { KnifeSwitch } from './KnifeSwitch'
import { MotionButton, Stage } from './Stage'
import { Wire } from './Wire'

export const SHORT_COIL = 3
export const LONG_COIL = 20

const WIDE_PAIR: BenchLayout = {
  ...WIDE,
  height: 740,
  battery: { x: 108, bottom: 600, cellWidth: 96, cellHeight: 52 },
  batteryReturn: 636,
  topWire: 96,
  coil: { ...WIDE.coil, radius: 46 },
  text: { small: 16, normal: 21 },
}
const TALL_PAIR: BenchLayout = {
  ...TALL,
  height: 384,
  battery: { ...TALL.battery, bottom: 330, cellHeight: 29 },
  batteryReturn: 352,
  coil: { ...TALL.coil, radius: 25 },
}

const coilReading = (length: number, closed: boolean) =>
  readBench({ cells: MAX_CELLS, length, closed, material: 'nichrome' })

/** The opening mystery: a short and a long coil side by side on one 12 V battery. */
export function TwoCoils({ closed, onToggle }: { closed: boolean; onToggle?: () => void }) {
  const tall = useMediaQuery('(max-width: 767px)')
  const reducedMotion = useReducedMotion()
  const [paused, setPaused] = useState(false)
  const running = !paused && !reducedMotion

  const layout = tall ? TALL_PAIR : WIDE_PAIR
  const { battery, batteryReturn, leftWire, rightWire, topWire, coil } = layout
  const upper = tall ? 150 : 268
  const lower = tall ? 276 : 530
  const short = useSmoothed(coilReading(SHORT_COIL, closed).current, reducedMotion)
  const long = useSmoothed(coilReading(LONG_COIL, closed).current, reducedMotion)
  const supply = MAX_CELLS * CELL_VOLTAGE
  const voltage = closed ? supply : 0
  const wire = tall ? 5 : 8
  const flow = { ...layout.charge, running }
  const label = { fontSize: layout.text.normal, className: 'fill-chalk font-medium' }

  return (
    <Stage
      layout={layout}
      label="Two coils on one battery"
      action={closed && !reducedMotion && <MotionButton paused={paused} onToggle={() => setPaused(!paused)} />}
    >
      <Wire
        width={wire}
        points={[
          { x: battery.x, y: battery.bottom },
          { x: battery.x, y: batteryReturn },
          { x: leftWire, y: batteryReturn },
          { x: leftWire, y: upper },
          { x: coil.x, y: upper },
        ]}
      />
      <Wire width={wire} points={[{ x: leftWire, y: lower }, { x: coil.x, y: lower }]} />
      <Wire
        width={wire}
        voltage={voltage}
        points={[
          { x: layout.switchEnd, y: topWire },
          { x: rightWire, y: topWire },
          { x: rightWire, y: lower },
          { x: coil.x + LONG_COIL * coil.perCm, y: lower },
        ]}
      />
      <Wire width={wire} voltage={voltage} points={[{ x: rightWire, y: upper }, { x: coil.x + SHORT_COIL * coil.perCm, y: upper }]} />
      <Wire
        width={wire}
        voltage={supply}
        points={[
          { x: layout.switchStart, y: topWire },
          { x: battery.x, y: topWire },
          { x: battery.x, y: stackTop(layout, MAX_CELLS) },
        ]}
      />

      <CoilGraphic {...coil} y={upper} woundLength={SHORT_COIL} liveLength={SHORT_COIL} glow={glowAt(short)} />
      <CoilGraphic {...coil} y={lower} woundLength={LONG_COIL} liveLength={LONG_COIL} glow={glowAt(long)} />

      {/* Shared wires carry both currents, so charge moves fastest there. */}
      <ChargeFlow
        {...flow}
        current={short + long}
        path={[
          { x: battery.x, y: battery.bottom },
          { x: battery.x, y: batteryReturn },
          { x: leftWire, y: batteryReturn },
          { x: leftWire, y: lower },
        ]}
      />
      <ChargeFlow
        {...flow}
        current={short}
        path={[
          { x: leftWire, y: lower },
          { x: leftWire, y: upper },
          { x: rightWire, y: upper },
        ]}
      />
      <ChargeFlow
        {...flow}
        current={long}
        path={[
          { x: leftWire, y: lower },
          { x: rightWire, y: lower },
          { x: rightWire, y: upper },
        ]}
      />
      <ChargeFlow
        {...flow}
        current={short + long}
        path={[
          { x: rightWire, y: upper },
          { x: rightWire, y: topWire },
          { x: battery.x, y: topWire },
          { x: battery.x, y: stackTop(layout, MAX_CELLS) },
        ]}
      />

      <text x={coil.x} y={upper + coil.radius + layout.text.normal * 1.7} {...label}>
        Short coil, {SHORT_COIL} cm
      </text>
      <text x={coil.x} y={lower + coil.radius + layout.text.normal * 1.7} {...label}>
        Long coil, {LONG_COIL} cm
      </text>
      <CellStack layout={layout} cells={MAX_CELLS} />
      <KnifeSwitch
        start={layout.switchStart}
        end={layout.switchEnd}
        y={topWire}
        scale={tall ? 0.7 : 1}
        closed={closed}
        onToggle={onToggle}
        hint={Boolean(onToggle)}
      />
    </Stage>
  )
}
