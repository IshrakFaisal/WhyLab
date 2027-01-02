import { StringsScene } from '../../components/second-way/StringsScene'
import { BD, CD, hang, reachOf, type Strings } from '../../simulations/dijkstra/strings'
import { erase } from './way'

const sizes = [10, 20, 30, 40]
const offTable = (s: Strings) => Object.values(hang(s).heights).filter((height) => height > 0).length - 1
const slack = (s: Strings, pair: string) => !hang(s).strings.find(({ from, to }) => from + to === pair)!.tight

export const STRINGS_WAY = erase<Strings>({
  title: 'A net of strings',
  titles: ['Lift the net', 'Pull it about', 'Call the height', 'What the strings worked out'],
  caption: 'Heights are true to scale, in cm. The balls are spread sideways so you can see every string.',
  Scene: StringsScene,
  still: true,
  size: { wide: { width: 1000, height: 660 }, tall: { width: 400, height: 410 } },
  controls: [
    { key: 'lift', label: 'Hand height', unit: 'cm', unitName: 'centimetres', min: 10, max: 80, step: 5 },
    { key: 'ab', label: 'String A–B', unit: 'cm', unitName: 'centimetres', min: 10, max: 40, step: 5 },
    { key: 'ac', label: 'String A–C', unit: 'cm', unitName: 'centimetres', min: 10, max: 40, step: 5 },
    { key: 'bc', label: 'String B–C', unit: 'cm', unitName: 'centimetres', min: 10, max: 40, step: 5 },
  ],
  start: { lift: 15, ab: 20, ac: 40, bc: 10 },

  wonder: {
    scene: { lift: 70, ab: 20, ac: 40, bc: 10 },
    story: 'Here the towns are balls and the roads are strings. Each string is as long as its toll. The net lies on a table. You are about to lift it by ball A, so the others dangle below.',
    question: 'The string from A to C is 40 cm long. How far below A will C hang?',
    options: ['40 cm, the length of its string', '30 cm', '70 cm, all the strings added up'],
    right: 1,
    answer: 'C hangs 30 cm below. The strings through B are only 20 + 10 cm long, so they pull tight first. The 40 cm string just sags.',
  },
  explore: {
    intro: 'Lift the net slowly and watch which ball leaves the table next. Amber strings are tight. Grey ones sag.',
    goals: [
      { text: 'Lift exactly two balls off the table', met: (s) => offTable(s) === 2 },
      { text: 'Lift all three', met: (s) => offTable(s) === 3 },
      { text: 'With all three up, make the string from A to C pull tight', met: (s) => offTable(s) === 3 && !slack(s, 'AC') },
    ],
  },
  result: { name: 'D below the hand', unit: 'cm', unitName: 'centimetres', max: 80, step: 5, of: (s) => reachOf(s).D },
  jobs: [
    {
      scene: { lift: 80, ab: 10, ac: 40, bc: 15 },
      question: `D hangs from B by ${BD} cm and from C by ${CD} cm. Once you lift it, how far below the hand does D hang?`,
      why: `Through B it is 10 + ${BD} = 30. Every chain through C is longer, so the string from C to D sags.`,
    },
    {
      scene: { lift: 80, ab: 40, ac: 20, bc: 10 },
      question: 'The same net with new lengths. How far below the hand does D hang this time?',
      why: `Through C it is 20 + ${CD} = 35. Now the string from B to D is the one that sags.`,
    },
  ],

  claims: [
    { text: 'D hangs as far down as all its strings together allow', predict: (s) => s.ab + BD + s.ac + CD },
    { text: 'D hangs on whichever string from A is shorter', predict: (s) => (s.ab <= s.ac ? s.ab + BD : s.ac + CD) },
    { text: 'D hangs as far down as the shortest chain from A', predict: (s) => Math.min(s.ab + BD, s.ac + CD, s.ab + s.bc + CD, s.ac + s.bc + BD) },
  ],
  cases: sizes.flatMap((ab) => sizes.flatMap((ac) => sizes.map((bc) => ({ lift: 80, ab, ac, bc })))),
  describe: ({ ab, ac, bc }) => `A–B at ${ab} cm, A–C at ${ac} cm and B–C at ${bc} cm`,

  law: {
    kind: 'A physical picture of a proven method',
    plate: <span className="text-xl font-bold">Hanging depth = shortest route</span>,
    reached: (
      <>
        As the hand rises, balls leave the table in order of distance, nearest first. That is the order in which{' '}
        <strong>Dijkstra’s algorithm</strong> locks its towns. The strings do it all at once. The algorithm does it one town at a time.
      </>
    ),
  },
  there: 'On the road map',
  match: [
    ['String length', 'Toll'],
    ['Depth below the hand', 'Cheapest price'],
    ['A ball leaves the table', 'A town is locked'],
    ['A tight string', 'A road on a cheapest route'],
    ['A sagging string', 'A road no cheapest route needs'],
  ],
  why: (
    <p>
      A ball falls until something stops it. The first chain to pull tight is the shortest, and after that the longer ones have no work to do. Shorter
      chains belong to nearer balls, so those are always lifted first.
    </p>
  ),
  firstWay: 'The lesson locked towns by their lowest tag, then showed that no later offer could beat it.',
  limits: (
    <>
      <p>
        The balls and strings must be light and thin, with no friction or tangles. A big map would be impossible to untangle, while the algorithm handles millions
        of roads.
      </p>
      <p>A string can’t have a negative length. Nor can the algorithm handle a negative toll, and now you can see why.</p>
    </>
  ),
})
