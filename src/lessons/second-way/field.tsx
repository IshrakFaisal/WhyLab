import { Letter, Next } from '../../components/curve/Symbols'
import { FieldScene } from '../../components/second-way/FieldScene'
import { cornerSide, type Field, nextSide, otherSide } from '../../simulations/newton-raphson/field'
import { formatReading } from '../../utils/format'
import { erase } from './way'

const extra = (field: Field) => cornerSide(field) ** 2

export const FIELD_WAY = erase<Field>({
  title: 'Squaring a field',
  titles: ['A field to swap', 'Cut and move', 'Call the new side', 'One step closer'],
  caption: 'Both fields are drawn to the same scale. The pieces are moved, never stretched.',
  Scene: FieldScene,
  still: true,
  size: { wide: { width: 1000, height: 500 }, tall: { width: 400, height: 500 } },
  controls: [
    { key: 'area', label: 'Area', unit: 'm²', unitName: 'square metres', min: 12, max: 36, step: 4 },
    { key: 'width', label: 'One side', unit: 'm', unitName: 'metres', min: 3, max: 10, step: 0.5 },
  ],
  start: { area: 16, width: 8 },

  wonder: {
    scene: { area: 16, width: 8 },
    story: 'No curve this time. Your field is 8 m by 2 m. You want to swap it for a square one of the same area. Your first idea is to go halfway between the two sides, so 5 m by 5 m.',
    question: 'Is that square the right size?',
    options: ['A little too big', 'Exactly right', 'A little too small'],
    right: 0,
    answer: '5 × 5 is 25 m², but the field has 16. Cut the long part in two and move one half round, and a corner is left empty. That corner is the mistake.',
  },
  explore: {
    intro: 'Change the area and one side. The other side follows, because the area is fixed. The blue half is moved round to make the square.',
    goals: [
      { text: 'Make a field that is already square', met: (s) => cornerSide(s) < 1e-9 },
      { text: 'Make the empty corner bigger than 4 m²', met: (s) => extra(s) > 4 },
      { text: 'Get the corner under 0.1 m² without a perfect square', met: (s) => cornerSide(s) > 1e-9 && extra(s) < 0.1 },
    ],
  },
  result: { name: 'New side', unit: 'm', unitName: 'metres', max: 10, step: 0.1, of: nextSide },
  jobs: [
    {
      scene: { area: 12, width: 6 },
      question: 'The field has 12 m² and one side of 6 m. How long is the new square’s side?',
      why: 'The other side is 12 ÷ 6 = 2. Halfway between 6 and 2 is 4. Its square is 16 m², so the corner is 4 m².',
    },
    {
      scene: { area: 12, width: 4 },
      question: 'Now use that 4 m as one side of the same 12 m² field. What is the next side?',
      why: 'The other side is 3, and halfway is 3.5. Its square is 12.25 m². The corner shrank from 4 m² to 0.25.',
    },
  ],

  claims: [
    { text: 'The new side is exactly the side of a square with that area', predict: (s) => Math.sqrt(s.area) },
    { text: 'The new side is halfway between the field’s two sides', predict: nextSide },
    { text: 'The new side is half the longer side', predict: (s) => Math.max(s.width, otherSide(s)) / 2 },
  ],
  cases: [4, 8, 6, 3, 5].flatMap((width) => [16, 12, 24, 36].map((area) => ({ area, width }))),
  describe: (s) => `a field of ${s.area} m², ${formatReading(s.width)} m by ${formatReading(otherSide(s))} m`,

  law: {
    kind: 'The same method, on the curve x² − area',
    plate: (
      <span className="text-2xl">
        <Next /> = (<Letter q="x" /> + area ÷ <Letter q="x" />) ÷ 2
      </span>
    ),
    reached: (
      <>
        On the curve x² − area, the height is x² − area and the slope is 2x. Put those into x − height ÷ slope and tidy up. What is left is halfway between x and area ÷ x. So cutting
        the field and following the line are <strong>the same step</strong>.
      </>
    ),
  },
  there: 'On the curve',
  match: [
    ['One side of the field', 'The guess'],
    ['Halfway between the two sides', 'Where the line lands'],
    ['The empty corner', 'The curve’s height above the rail at the new guess'],
    ['A field that is already square', 'The crossing'],
  ],
  why: (
    <>
      <p>The pieces cover the same ground before and after the move. So the new square is the old area plus one small corner, and that corner is all the error there is.</p>
      <p>The corner’s side is half the difference between the two sides. Once they nearly agree, half of a small number squared is tiny. That is why the right digits double.</p>
    </>
  ),
  firstWay: 'The lesson followed straight lines down a curve, each one from where the last had landed.',
  limits: (
    <p>
      This picture only finds square roots. The straight lines work on any smooth curve, but they can also get lost there. This cannot: from any side you choose, the next one is never too
      short, and after that it only gets closer.
    </p>
  ),
})
