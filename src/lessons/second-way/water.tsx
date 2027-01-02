import { WaterScene } from '../../components/second-way/WaterScene'
import { Sym } from '../../components/ui/Equation'
import { flowOf, type Water } from '../../simulations/ohms-law/water'
import { erase } from './way'

const sizes = [10, 20, 30, 40, 50, 60]

export const WATER_WAY = erase<Water>({
  title: 'A tank and a thin tube',
  titles: ['Twice as high, same flow', 'Play with the plumbing', 'Call the flow', 'What the water obeys'],
  caption: 'The tube is drawn far wider than its real half millimetre. The jug shows one minute of flow.',
  Scene: WaterScene,
  size: { wide: { width: 1000, height: 690 }, tall: { width: 400, height: 452 } },
  controls: [
    { key: 'height', label: 'Water height', unit: 'cm', unitName: 'centimetres', min: 10, max: 60, step: 5 },
    { key: 'tube', label: 'Tube length', unit: 'cm', unitName: 'centimetres', min: 10, max: 60, step: 5 },
  ],
  start: { height: 20, tube: 40 },

  wonder: {
    scene: { height: 20, tube: 20 },
    story: 'Forget electricity for a moment. This tank empties through a thin tube and fills a jug with 1 mL each minute. A second tank stands twice as high, yet fills its jug at exactly the same rate.',
    question: 'What is different about the second tank’s tube?',
    options: ['It is half as long', 'It is twice as long', 'It is four times as long'],
    right: 1,
    answer: 'It is twice as long. Double the height pushes twice as hard, and double the tube holds the water back twice as much. The two cancel.',
  },
  explore: {
    intro: 'Raise the water and stretch the tube. Look inside it: water clings to the wall and slides fastest down the middle.',
    goals: [
      { text: 'Get at least 4 mL a minute', met: (s) => flowOf(s) >= 4 },
      { text: 'Get exactly 1 mL a minute with the water at 60 cm', met: (s) => s.height === 60 && flowOf(s) === 1 },
      { text: 'Get exactly 1 mL a minute again, with the water at 30 cm', met: (s) => s.height === 30 && flowOf(s) === 1 },
    ],
  },
  result: { name: 'Flow', unit: 'mL/min', unitName: 'millilitres per minute', max: 6, step: 0.1, of: flowOf },
  jobs: [
    {
      scene: { height: 40, tube: 20 },
      question: 'The water stands 40 cm high and the tube is 20 cm long. How much flows each minute?',
      why: '40 ÷ 20 = 2. Each centimetre of tube has 2 cm of height pushing on it.',
    },
    {
      scene: { height: 20, tube: 50 },
      question: 'Now a low tank and a long tube: 20 cm high, 50 cm long. How much flows?',
      why: '20 ÷ 50 = 0.4. A longer tube spreads the same push thinner.',
    },
  ],

  claims: [
    // From 10 cm to 20 cm of tube the flow halves. This claim takes off the same amount again for each further 10 cm.
    { text: 'Every extra 10 cm of tube takes away the same amount of flow', predict: ({ height, tube }) => Math.max(0, height / 10 - ((tube - 10) * height) / 200) },
    { text: 'The flow is the height divided by the tube’s length', predict: ({ height, tube }) => height / tube },
    { text: 'Only the height matters once the tube is full', predict: ({ height }) => height / 20 },
  ],
  cases: sizes.flatMap((tube) => sizes.map((height) => ({ height, tube }))),
  describe: ({ height, tube }) => `water at ${height} cm and a ${tube} cm tube`,

  law: {
    kind: 'Two measured laws with one pattern',
    plate: (
      <span className="text-4xl">
        <Sym q="I" /> = <Sym q="V" /> ÷ <Sym q="R" />
      </span>
    ),
    reached: (
      <>
        Swap the words and you have <strong>Ohm’s law</strong>. Flow is push divided by how hard the path holds back. It
        is the same as <Sym q="V" /> = <Sym q="I" /> × <Sym q="R" />.
      </>
    ),
  },
  match: [
    ['Water height pushes', 'Voltage pushes'],
    ['Flow through the tube', 'Current through the coil'],
    ['A long, thin tube holds water back', 'A long, thin wire resists'],
    ['No water is lost on the way', 'No charge is lost on the way'],
  ],
  why: (
    <p>
      In both, something rubs all the way along: water on the tube’s wall, electrons on the metal’s atoms. Steady rubbing
      needs a steady push on every centimetre, so the flow follows push ÷ length.
    </p>
  ),
  firstWay: 'The lesson measured volts and amperes, then looked at electrons drifting inside the wire.',
  limits: (
    <>
      <p>
        This is a comparison, not a proof. It shows the same pattern in a thing you can picture. Only measurements on the
        wire show that the wire follows it.
      </p>
      <p>
        It also breaks at times. Fast water in a wide pipe swirls, and then twice the push gives less than twice the flow.
        And a cut pipe spills, while a cut wire simply stops.
      </p>
    </>
  ),
})

