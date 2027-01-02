import { SheetsScene } from '../../components/second-way/SheetsScene'
import { Value } from '../../components/ui/Equation'
import { batteryAlone, type Sheets, together } from '../../simulations/norton/sheets'
import { erase } from './way'

const out = (sheets: Sheets) => together(sheets).out

export const SHEETS_WAY = erase<Sheets>({
  title: 'Two drawings, added together',
  titles: ['One push at a time', 'Push from both sides', 'Add the drawings', 'What the sum says'],
  caption: 'Arrows point from + to −. A thicker arrow is a larger current.',
  Scene: SheetsScene,
  size: { wide: { width: 1000, height: 690 }, tall: { width: 400, height: 520 } },
  controls: [
    { key: 'battery', label: 'Battery inside', unit: 'V', unitName: 'volts', min: 6, max: 18, step: 6 },
    { key: 'held', label: 'Terminals held at', unit: 'V', unitName: 'volts', min: 0, max: 16, step: 1 },
  ],
  start: { battery: 18, held: 0 },

  wonder: {
    scene: { battery: 18, held: 4 },
    story: 'This is the sealed box again, drawn with one push at a time. With only its battery working and plain wire across the terminals, 3 A comes out. With the battery off and a 4 V supply holding the terminals, 1 A goes back in.',
    question: 'Both work at once. How much comes out?',
    options: ['4 A', '3 A', '2 A'],
    right: 2,
    answer: '2 A comes out. Each push acts as if the other weren’t there, so you add the two drawings wire by wire: 3 A out and 1 A in leave 2 A out.',
  },
  explore: {
    intro: 'Move each push and watch which drawing changes. The bottom one is always their sum.',
    goals: [
      { text: 'Hold the terminals so that nothing flows out', met: (s) => out(s) === 0 },
      { text: 'Push current back into the box', met: (s) => out(s) < -1e-9 },
      { text: 'Change the battery, and see which drawing stays the same', met: (s) => s.battery < 18 },
    ],
  },
  result: { name: 'Current out', unit: 'A', unitName: 'amperes', max: 3, step: 0.25, of: out },
  jobs: [
    {
      scene: { battery: 18, held: 6 },
      question: 'The battery alone sends out 3 A. The supply at 6 V alone pushes 1.5 A in. What comes out with both?',
      why: '3 − 1.5 = 1.5 A.',
    },
    {
      scene: { battery: 12, held: 4 },
      question: 'The battery is now 12 V and the terminals are held at 4 V. Read the two drawings and add them.',
      why: 'The first drawing gives 2 A out and the second 1 A in, which leaves 1 A.',
    },
  ],

  claims: [
    { text: 'The current out never changes, because the battery sets it', predict: (sheets) => batteryAlone(sheets).out },
    { text: 'The current out drops by 1 A for every 12 V, because only the 12 Ω coil takes some', predict: (sheets) => batteryAlone(sheets).out - sheets.held / 12 },
    { text: 'The current out is the battery’s 0 V current, less 1 A for every 4 V held', predict: (sheets) => batteryAlone(sheets).out - sheets.held / 4 },
  ],
  cases: [18, 12, 6].flatMap((battery) => [0, 4, 8, 12, 2, 6, 16].map((held) => ({ battery, held }))),
  describe: ({ battery, held }) => `the battery at ${battery} V and the terminals held at ${held} V`,

  law: {
    kind: 'Result for circuits whose parts stay in proportion',
    plate: (
      <span className="text-3xl">
        <i className="font-math font-semibold text-amp-ink">I</i> = <Value q="I">3 A</Value> − <i className="font-math font-semibold text-volt-ink">V</i> ÷ <Value q="R">4 Ω</Value>
      </span>
    ),
    reached: (
      <>
        With the 18 V battery, the first drawing is a steady 3 A, and the second behaves like one 4 Ω coil. A box with just
        those two parts does the same. That is <strong>Norton’s theorem</strong>.
      </>
    ),
  },
  match: [
    ['First drawing: terminals at 0 V', 'The steady source, 3 A'],
    ['Second drawing: battery off', 'The coil beside it, 4 Ω'],
    ['Adding the drawings', 'Connecting the two side by side'],
  ],
  why: (
    <p>
      In every part here, twice the voltage gives twice the current. Pushes of that kind never get in each other’s way, so
      their effects simply add. This is called <strong>superposition</strong>.
    </p>
  ),
  firstWay: 'The lesson joined the terminals with wire, then tracked the current that went missing as the voltage rose.',
  limits: (
    <>
      <p>Currents and voltages add. Heat does not, because it grows with the square of the current.</p>
      <p>
        A tungsten coil or a solar cell doesn’t stay in proportion. Its current under two pushes isn’t the sum of the two
        currents, and no steady source with one coil can copy it everywhere.
      </p>
    </>
  ),
})
