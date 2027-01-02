import { Part } from '../../components/track/Symbols'
import { SkatersScene } from '../../components/second-way/SkatersScene'
import { otherSpeed, type Skaters } from '../../simulations/momentum/skaters'
import { erase } from './way'

const masses = [60, 40, 50, 70, 80]
const near = (a: number, b: number) => Math.abs(a - b) < 1e-9

export const SKATERS_WAY = erase<Skaters>({
  title: 'Two skaters push off',
  titles: ['Hands together', 'Push them apart', 'Call the speed', 'What the ice keeps level'],
  caption: 'Distances are true to scale, one second after the push. The ice has no friction. The skaters’ shapes are only for show.',
  Scene: SkatersScene,
  size: { wide: { width: 1000, height: 550 }, tall: { width: 400, height: 330 } },
  controls: [
    { key: 'a', label: 'Skater A mass', unit: 'kg', unitName: 'kilograms', min: 40, max: 80, step: 10 },
    { key: 'b', label: 'Skater B mass', unit: 'kg', unitName: 'kilograms', min: 40, max: 80, step: 10 },
    { key: 'v', label: 'Skater A speed', unit: 'm/s', unitName: 'metres per second', min: 0.5, max: 2, step: 0.5 },
  ],
  start: { a: 70, b: 50, v: 1 },

  wonder: {
    scene: { a: 80, b: 40, v: 1 },
    story: 'No track this time, and no crash. Two skaters stand still on ice, palms together. They push. Skater A has 80 kg and glides off at 1 m/s. Skater B has half the mass.',
    question: 'How fast does skater B glide the other way?',
    options: ['1 m/s, the same as A', '0.5 m/s, half as fast', '2 m/s, twice as fast'],
    right: 2,
    answer: '2 m/s. Half the mass, twice the speed. It makes no difference which of them did the pushing.',
  },
  explore: {
    intro: 'Change the masses and how fast A leaves. B’s speed follows. The plank below puts each skater’s mass where they are after one second.',
    goals: [
      { text: 'Make both glide at the same speed', met: (s) => near(otherSpeed(s), s.v) },
      { text: 'Make B glide more slowly than A', met: (s) => otherSpeed(s) < s.v - 1e-9 },
      { text: 'Get B 4 metres away after one second', met: (s) => near(otherSpeed(s), 4) },
    ],
  },
  result: { name: 'Skater B speed', unit: 'm/s', unitName: 'metres per second', max: 4, step: 0.1, of: otherSpeed },
  jobs: [
    {
      scene: { a: 60, b: 40, v: 1 },
      question: 'A has 60 kg and leaves at 1 m/s. B has 40 kg. How fast does B leave?',
      why: '60 × 1 = 60, and 40 × 1.5 is also 60.',
    },
    {
      scene: { a: 80, b: 50, v: 1.5 },
      question: 'Now A has 80 kg and leaves at 1.5 m/s. B has 50 kg. How fast does B leave?',
      why: '80 × 1.5 = 120, and 50 × 2.4 is also 120.',
    },
  ],

  claims: [
    { text: 'Both always leave at the same speed', predict: (s) => s.v },
    { text: 'The heavier skater leaves faster, in step with the mass', predict: (s) => (s.v * s.b) / s.a },
    { text: 'Mass times speed is the same for both', predict: (s) => (s.a * s.v) / s.b },
  ],
  cases: [1, 2].flatMap((v) => masses.flatMap((a) => masses.map((b) => ({ a, b, v })))),
  describe: ({ a, b, v }) => `A at ${a} kg and ${v} m/s, and B at ${b} kg`,

  law: {
    kind: 'A conservation principle',
    plate: (
      <span className="text-2xl">
        0 = <Part q="m" cart={1} />
        <Part q="v" cart={1} /> + <Part q="m" cart={2} />
        <Part q="v" cart={2} />
      </span>
    ),
    reached: (
      <>
        Before the push nothing moved, so the total of mass times velocity was 0. A goes left, which counts as negative, and B goes right by just as much. The total is still 0. Mass
        times velocity is <strong>momentum</strong>, and no push between the two can change its total.
      </>
    ),
  },
  there: 'On the track',
  match: [
    ['Standing still: total 0', 'Cart 1 rolling in: total above 0'],
    ['Palms pushing', 'Putty or a spring'],
    ['A gains as much leftwards as B gains rightwards', 'One cart gains what the other loses'],
    ['The balance point stays at the start line', 'The balance point rolls on steadily'],
  ],
  why: (
    <>
      <p>A pushes on B exactly as hard as B pushes on A, for exactly as long. So each gains the same amount of mass times velocity, in opposite directions.</p>
      <p>
        The plank shows it in one picture. In one second each skater moves as many metres as their speed. Mass times distance is then the same on both sides, which is the rule for a
        balanced plank. Inside pushes can’t move the balance point.
      </p>
    </>
  ),
  firstWay: 'The lesson crashed carts together and searched for a total that no crash could change.',
  limits: (
    <p>
      Real ice rubs a little, and a skater who digs in a blade pushes on the Earth. Then the two skaters’ total does change, and the ice and the Earth carry the rest.
    </p>
  ),
})
