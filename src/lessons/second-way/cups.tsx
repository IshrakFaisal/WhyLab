import { Volts } from '../../components/loop/Symbols'
import { CupsScene } from '../../components/second-way/CupsScene'
import { type Cups, heatOf } from '../../simulations/kvl/cups'
import { CELL_VOLTAGE } from '../../simulations/ohms-law/bench'
import { erase } from './way'

const last = (cups: Cups) => heatOf(cups).cups[2]
const coil = (key: keyof Cups, label: string) => ({ key, label, unit: 'Ω', unitName: 'ohms', min: 3, max: 8, step: 1 })

export const CUPS_WAY = erase<Cups>({
  title: 'Three cups of water',
  titles: ['The warmest cup', 'Warm the cups', 'How warm is the third?', 'Share out the energy'],
  caption: 'Each cup holds 50 g of water and loses no heat. Totals are for one minute, rounded.',
  Scene: CupsScene,
  size: { wide: { width: 1000, height: 690 }, tall: { width: 400, height: 470 } },
  controls: [
    { key: 'cells', label: 'Battery', unit: 'cells', unitName: 'cells of 1.5 volts', min: 3, max: 8, step: 1 },
    coil('one', 'Coil in cup 1'),
    coil('two', 'Coil in cup 2'),
    coil('three', 'Coil in cup 3'),
  ],
  start: { cells: 6, one: 3, two: 4, three: 5 },

  wonder: {
    scene: { cells: 8, one: 4, two: 3, three: 8 },
    story: 'One wire runs from the battery through three cups of water and back. A heating coil sits in each cup, and the same current passes through them all.',
    question: 'After a minute, which cup is warmest?',
    options: ['Cup 1, which the current reaches first', 'Cup 3, which has the longest coil', 'None, because the current is the same'],
    right: 1,
    answer: 'Cup 3. Being first gives no advantage. The same current warms a longer coil more, so cup 3 gets twice the heat of cup 1.',
  },
  explore: {
    intro: 'Change the battery and the coils. Under the cups, the top bar is what the battery gave in a minute. The bar below puts the three cups end to end.',
    goals: [
      { text: 'Give all three cups the same heat', met: (s) => s.one === s.two && s.two === s.three },
      { text: 'Give cup 1 as much as cups 2 and 3 together', met: (s) => s.one === s.two + s.three },
      { text: 'Make the battery give more than 800 J', met: (s) => heatOf(s).given > 800 },
    ],
  },
  result: { name: 'Heat in cup 3', unit: 'J', unitName: 'joules', max: 900, step: 15, of: last },
  jobs: [
    {
      scene: { cells: 8, one: 4, two: 3, three: 5 },
      question: 'The thermometer in cup 3 is broken. The battery gave 720 J. Cup 1 got 240 J and cup 2 got 180 J. What did cup 3 get?',
      why: '720 − 240 − 180 = 300 J. The energy had nowhere else to go.',
    },
    {
      scene: { cells: 6, one: 8, two: 4, three: 6 },
      question: 'A weaker battery and new coils. The battery gave 270 J. Cup 1 got 120 J and cup 2 got 60 J. And cup 3?',
      why: '270 − 120 − 60 = 90 J. The bars still have to end together.',
    },
  ],

  claims: [
    { text: 'The battery’s energy is shared equally, a third for each cup', predict: (cups) => heatOf(cups).given / 3 },
    { text: 'The cups together collect exactly what the battery gives', predict: (cups) => heatOf(cups).given - heatOf(cups).cups[0] - heatOf(cups).cups[1] },
    { text: 'Each ohm of coil always collects 60 J, whatever the other cups hold', predict: ({ three }) => three * 60 },
  ],
  cases: [4, 6, 8].flatMap((cells) => [[3, 3, 3], [3, 3, 6], [4, 3, 5], [6, 4, 3], [8, 3, 5], [8, 8, 8]].map(([one, two, three]) => ({ cells, one: one!, two: two!, three: three! }))),
  describe: ({ cells, one, two, three }) => `${cells * CELL_VOLTAGE} V and coils of ${one}, ${two} and ${three} Ω`,

  law: {
    kind: 'Conservation of energy',
    plate: (
      <span className="text-3xl whitespace-nowrap">
        <Volts /> = <Volts coil={1} /> + <Volts coil={2} /> + <Volts coil={3} />
      </span>
    ),
    reached: (
      <>
        Divide every bar by the charge that went round. Joules per coulomb are volts, so the battery’s volts equal the
        coils’ volts added up. That is <strong>Kirchhoff’s voltage law</strong>, found with thermometers alone.
      </>
    ),
  },
  match: [
    ['Energy the battery gave ÷ charge', 'Battery voltage'],
    ['Heat in a cup ÷ charge', 'Voltage across its coil'],
    ['The bars are the same length', 'The voltages add up to zero round the loop'],
  ],
  why: (
    <p>
      The coils only turn electrical energy into heat. None appears from nowhere and none is lost, so the cups must
      collect all of it. The same charge passes every part, so you can divide both sides by it.
    </p>
  ),
  firstWay: 'The lesson followed voltage as a height and came back level after a walk round the loop.',
  limits: (
    <>
      <p>Real cups leak heat, and a real battery warms up itself. Count those too, and the energy still adds up.</p>
      <p>
        If a changing magnetic field passes through the loop, it feeds in energy as well. The battery’s bar is then too
        short until you add that share.
      </p>
    </>
  ),
})
