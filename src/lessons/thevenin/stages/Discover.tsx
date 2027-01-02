import { boxLine, BoxPlot } from '../../../components/boxes/BoxPlot'
import { BoxTable } from '../../../components/boxes/BoxTable'
import { Hidden, LiveStandIn } from '../../../components/boxes/Symbols'
import { Note } from '../../../components/ui/Note'
import { readNetwork, BOX_A } from '../../../simulations/thevenin/box'
import { FIRST_BUILD } from '../lesson'
import { type Build, builtVoltage, connected, formatVolts, loadName, misses, type Reading, standInOf } from '../readings'
import type { StageProps } from './StageProps'

export function Discover({ state }: StageProps) {
  const { build, readings, matched, bench } = state
  const missed = misses(build, readings)
  const plot = (
    <BoxPlot
      readings={readings}
      curves={boxLine('your box', standInOf(build))}
      summary={`Voltage against current. Your box’s line passes through ${readings.length - missed.length} of ${readings.length} readings.`}
    />
  )
  if (matched) {
    const { voltage, current } = readNetwork(BOX_A, connected(bench))
    return (
      <>
        <p>
          A perfect match, at all {readings.length} loads. This is exactly what box B holds. And box A, with its 18 V
          battery and two coils, can’t be told apart from it.
        </p>
        <div className="animate-enter plate motion-reduce:animate-none">
          <LiveStandIn standIn={standInOf(build)} voltage={voltage} current={current} />
        </div>
        <p>
          <Hidden q="V" /> is the voltage with nothing connected. <Hidden q="R" /> is the one coil that stands in for
          everything else inside.
        </p>
        {plot}
        <p>
          This is <strong>Thevenin's theorem</strong>. From two terminals, any network of ideal batteries and ordinary
          resistors acts like one battery and one resistor in a row. The telegraph engineer Léon Charles Thévenin
          published it in 1883. Hermann von Helmholtz had found it 30 years earlier.
        </p>
        <p className="text-sm text-muted">
          It is a mathematical theorem that follows from Ohm’s and Kirchhoff’s laws. This bench is programmed with ideal
          parts, so it illustrates the theorem rather than proving it.
        </p>
      </>
    )
  }
  const changed = build.cells !== FIRST_BUILD.cells || build.coil !== FIRST_BUILD.coil
  return (
    <>
      <p>
        Box B holds one battery and one coil. Which ones? Build your own copy in its place. Change the cells and the
        hidden coil until your line runs through every reading.
      </p>
      {plot}
      <Note>{changed && <Miss build={build} reading={missed[0]!} />}</Note>
      <BoxTable readings={readings} yours={{ q: 'V', show: (reading) => `${formatVolts(builtVoltage(build, reading))} V` }} />
    </>
  )
}

/** Explains the first reading the student's box gets wrong. Readings start with nothing connected. */
function Miss({ build, reading }: { build: Build; reading: Reading }) {
  const yours = builtVoltage(build, reading)
  if (reading.load === null) {
    return (
      <p>
        With nothing connected, your box shows {formatVolts(yours)}&nbsp;V instead of {formatVolts(reading.voltage)}
        &nbsp;V. No current flows then, so your coil takes nothing. Only the battery matters.
      </p>
    )
  }
  return (
    <p>
      Your battery is right. But with {loadName(reading.load)}, your box shows {formatVolts(yours)}&nbsp;V instead of{' '}
      {formatVolts(reading.voltage)}&nbsp;V. Your hidden coil takes too {yours > reading.voltage ? 'little' : 'much'}.
    </p>
  )
}
