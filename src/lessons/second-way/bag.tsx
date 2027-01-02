import { BagScene } from '../../components/second-way/BagScene'
import { type Bag, dearestFirst, fill, type Heap, mostWorth, orderBy, priceOf, WEIGHTS, worth } from '../../simulations/greedy/bag'
import { erase } from './way'

const taken = (bag: Bag, heap: Heap) => fill(bag, dearestFirst(bag)).find((part) => part.heap === heap)!.kg
const price = (key: 'a' | 'b' | 'c', heap: Heap) => ({ key, label: `${heap}, per kg`, unit: '', unitName: 'coins per kilogram', min: 1, max: 9, step: 1 })

export const BAG_WAY = erase<Bag>({
  title: 'Filling a bag with spice',
  titles: ['A bag too small', 'Change the prices', 'Call the value', 'One heap at a time'],
  caption: 'Each block is as wide as its weight and as tall as its price per kg. So its area is what it is worth.',
  Scene: BagScene,
  still: true,
  size: { wide: { width: 1000, height: 640 }, tall: { width: 400, height: 430 } },
  controls: [{ key: 'bag', label: 'Bag holds', unit: 'kg', unitName: 'kilograms', min: 1, max: 9, step: 1 }, price('a', 'A'), price('b', 'B'), price('c', 'C')],
  start: { bag: 4, a: 6, b: 4, c: 3 },

  wonder: {
    scene: { bag: 5, a: 4, b: 6, c: 5 },
    story: 'Three heaps of spice, and a bag that holds 5 kg. Take as much as you like from any heap. You want the bag to be worth as much as possible.',
    question: 'Which heap goes in first?',
    options: ['Heap C. It is worth the most, and it fills the bag exactly', 'Heap B. Each kg of it is worth the most', 'Heap A. It leaves the most room for the others'],
    right: 1,
    answer: 'B goes first. Its 3 kg are worth 18, and 2 kg of C add 10. That makes 28. Heap C alone would be worth 25.',
  },
  explore: {
    intro: 'The bag below always holds the most valuable mix. Change the prices and watch which heap moves to the front.',
    goals: [
      { text: 'Get all 5 kg of heap C into the bag', met: (s) => taken(s, 'C') === WEIGHTS.C },
      { text: 'Leave heap A out completely', met: (s) => taken(s, 'A') === 0 },
      { text: 'Make the bag worth exactly 30', met: (s) => mostWorth(s) === 30 },
    ],
  },
  result: { name: 'Bag’s value', unit: '', unitName: 'coins', max: 60, step: 1, of: mostWorth },
  jobs: [
    {
      scene: { bag: 4, a: 3, b: 7, c: 5 },
      question: 'The bag holds 4 kg. What is the most it can be worth?',
      why: 'All 3 kg of B are worth 21. The last kg comes from C and adds 5, so 26.',
    },
    {
      scene: { bag: 6, a: 8, b: 2, c: 4 },
      question: 'Now it holds 6 kg, and the prices have changed. What is the most it can be worth?',
      why: 'The 2 kg of A are worth 16. Then 4 kg of C add another 16, so 32.',
    },
  ],

  claims: [
    { text: 'Fill up from the heaviest heap first', predict: (s) => worth(s, orderBy((heap) => WEIGHTS[heap])) },
    { text: 'Fill up from the heap that is worth the most in total', predict: (s) => worth(s, orderBy((heap) => WEIGHTS[heap] * priceOf(s, heap))) },
    { text: 'Fill up from the heap with the highest price per kg, then the next highest', predict: (s) => worth(s, dearestFirst(s)) },
  ],
  cases: [3, 5, 7].flatMap((bag) => [2, 4, 6].flatMap((a) => [2, 4, 6].flatMap((b) => [2, 4, 6].map((c) => ({ bag, a, b, c }))))),
  describe: ({ bag, a, b, c }) => `a ${bag} kg bag and prices of ${a}, ${b} and ${c}`,

  law: {
    kind: 'The same method on a new problem',
    plate: <span className="text-xl font-bold">Best piece first. Never take it back.</span>,
    reached: (
      <>
        This is <strong>the greedy algorithm</strong> again. It takes what looks best right now and never changes its mind. For a bag like this one,
        that always gives the best result.
      </>
    ),
  },
  there: 'With coins',
  match: [
    ['Dearest heap first', 'Largest coin first'],
    ['The bag is full', 'The amount is paid'],
    ['A heap can be split', 'Each coin divides the next'],
    ['Solid bars', 'Coins of 1, 3 and 4'],
  ],
  why: (
    <p>
      Suppose the bag holds some cheap spice while a dearer one is still outside. Swap 1 kg of one for the other. The weight stays the same and the value goes up,
      so that bag wasn’t the best. Only a bag filled from the dearest down has no swap left.
    </p>
  ),
  firstWay: 'The lesson counted coins, and traded small ones for a large one until no swap was left.',
  limits: (
    <p>
      The swap needs spice you can split. Say the heaps were solid bars and the bag held 6 kg: one bar of 4 kg at 5 per kg, and two of 3 kg at 4 per kg. Dearest
      first takes the 4 kg bar, and nothing else fits. That is worth 20. The two 3 kg bars are worth 24. It is the same trap as paying 6 with a 4.
    </p>
  ),
})
