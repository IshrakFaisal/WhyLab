import { CurrentPlot, steadyLine } from '../../../components/boxes/BoxPlot'
import { BoxTable } from '../../../components/boxes/BoxTable'
import { Hidden, LiveSteady } from '../../../components/boxes/Symbols'
import { Note } from '../../../components/ui/Note'
import { readSteady, type Steady } from '../../../simulations/norton/box'
import { formatCurrent } from '../../../utils/format'
import { connected, formatVolts, type Reading } from '../../thevenin/readings'
import { FIRST_BUILD } from '../lesson'
import { builtCurrent, loadName, misses } from '../readings'
import type { StageProps } from './StageProps'

export function Discover({ state }: StageProps) {
  const { build, readings, matched, bench } = state
  const missed = misses(build, readings)
  const plot = (
    <CurrentPlot
      readings={readings}
      curves={steadyLine('your box', build)}
      summary={`Current against voltage. Your box’s line passes through ${readings.length - missed.length} of ${readings.length} readings.`}
    />
  )
  if (matched) {
    const { voltage, current } = readSteady(build, connected(bench))
    return (
      <>
        <p>
          A perfect match, at all {readings.length} readings. There’s no battery in your box, yet from outside nothing
          sets it apart from box A. And now the missing current has an address: your own 4 Ω coil.
        </p>
        <div className="animate-enter plate motion-reduce:animate-none">
          <LiveSteady steady={build} voltage={voltage} current={current} />
        </div>
        <p>
          <Hidden q="I" sub="N" /> is the current through plain wire. <Hidden q="R" sub="N" /> is the one coil that takes
          the rest.
        </p>
        {plot}
        <p>
          This is <strong>Norton's theorem</strong>. From two terminals, any network of ideal sources and ordinary
          resistors acts like one steady source with one resistor beside it, provided some
          resistance stands in the way. Edward Norton, an engineer at Bell Labs,
          described it in 1926. Hans Ferdinand Mayer published the same idea in Germany that year.
        </p>
        <p className="text-sm text-muted">
          It is a mathematical theorem that follows from Ohm’s and Kirchhoff’s laws. This bench is programmed with ideal
          parts, so it illustrates the theorem rather than proving it.
        </p>
      </>
    )
  }
  const changed = build.amps !== FIRST_BUILD.amps || build.coil !== FIRST_BUILD.coil
  return (
    <>
      <p>
        Your box has no battery. It has a <strong>steady source</strong>, which pushes the same current whatever is
        connected. LED drivers are built to do this. Tap its arrows and slide the hidden coil until your line runs
        through every reading.
      </p>
      {plot}
      <Note>{changed && <Miss build={build} reading={missed[0]!} />}</Note>
      <BoxTable readings={readings} yours={{ q: 'I', show: (reading) => `${formatCurrent(builtCurrent(build, reading))} A` }} />
    </>
  )
}

/** Explains the first reading the student's box gets wrong. Readings start with plain wire. */
function Miss({ build, reading }: { build: Steady; reading: Reading }) {
  const yours = readSteady(build, reading.load)
  if (reading.load === 0) {
    return (
      <p>
        Through plain wire, your box gives {formatCurrent(yours.current)}&nbsp;A instead of {formatCurrent(reading.current)}
        &nbsp;A. The wire leaves no voltage for your coil, so your coil takes nothing. Only the source matters.
      </p>
    )
  }
  const [mine, real, unit] =
    reading.load === null ? [formatVolts(yours.voltage), formatVolts(reading.voltage), 'V'] : [formatCurrent(yours.current), formatCurrent(reading.current), 'A']
  return (
    <p>
      Your source is right. But with {loadName(reading.load)}, your box gives {mine}&nbsp;{unit} instead of {real}&nbsp;
      {unit}. Your hidden coil takes too {yours.voltage > reading.voltage ? 'little' : 'much'} current.
    </p>
  )
}
