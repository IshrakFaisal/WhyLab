import { TripsScene } from '../../components/second-way/TripsScene'
import { middleOf, type Trips } from '../../simulations/kcl/trips'
import { erase } from './way'

const size = (trips: Trips) => Math.abs(middleOf(trips))
const amps = [0, 1, 2, 3, -1, -2, -3]
const turn = (value: number) => (value === 0 ? 'no trip' : `${Math.abs(value)} A ${value > 0 ? 'clockwise' : 'anticlockwise'}`)

export const TRIPS_WAY = erase<Trips>({
  title: 'Two round trips, one shared wire',
  titles: ['The wire they share', 'Send them round', 'Read the middle meter', 'A loop has no ends'],
  caption: 'Dots show which trip each ampere is counted in. Real electrons carry no such label.',
  Scene: TripsScene,
  size: { wide: { width: 1000, height: 690 }, tall: { width: 400, height: 452 } },
  controls: [
    { key: 'left', label: 'Left trip, clockwise', unit: 'A', unitName: 'amperes clockwise', min: -3, max: 3, step: 0.5 },
    { key: 'right', label: 'Right trip, clockwise', unit: 'A', unitName: 'amperes clockwise', min: -3, max: 3, step: 0.5 },
  ],
  start: { left: 2, right: 0 },

  wonder: {
    scene: { left: 3, right: 1 },
    story: 'Two currents go round and round. 3 A circles the left loop and 1 A circles the right loop, both clockwise. They share the wire in the middle.',
    question: 'What does the meter in the middle wire read?',
    options: ['4 A', '3 A', '2 A'],
    right: 2,
    answer: 'It reads 2 A. Both trips run clockwise, so they pass through the shared wire in opposite directions. One takes back part of the other.',
  },
  explore: {
    intro: 'Set each trip yourself. Below zero, it runs the other way. Watch what reaches the top junction and what leaves it.',
    goals: [
      { text: 'Make the middle wire carry nothing while both trips run', met: (s) => s.left !== 0 && middleOf(s) === 0 },
      { text: 'Make the middle wire carry more than either outer wire', met: (s) => size(s) > Math.max(Math.abs(s.left), Math.abs(s.right)) },
      { text: 'Reverse the middle wire, so its current flows up', met: (s) => middleOf(s) < 0 },
    ],
  },
  result: { name: 'Middle wire', unit: 'A', unitName: 'amperes', max: 6, step: 0.5, of: size },
  jobs: [
    {
      scene: { left: 2.5, right: 1 },
      question: 'The left trip is 2.5 A and the right trip 1 A, both clockwise. What does the middle meter read?',
      why: 'They meet head on in the middle, so 2.5 − 1 = 1.5 A is left.',
    },
    {
      scene: { left: 2, right: -3 },
      question: 'Now the right trip runs the other way: 2 A clockwise on the left, 3 A anticlockwise on the right. And now?',
      why: 'This time both run down the middle wire, so they add: 2 + 3 = 5 A.',
    },
  ],

  claims: [
    { text: 'The middle wire carries both trips, so its current is always the sum of their sizes', predict: ({ left, right }) => Math.abs(left) + Math.abs(right) },
    { text: 'The bigger trip wins, and the middle wire carries just that one', predict: ({ left, right }) => Math.max(Math.abs(left), Math.abs(right)) },
    {
      text: 'What flows into a junction flows out of it, and that fixes the middle wire',
      // Worked out at the top junction: whatever the outer wires bring and don't take away.
      predict: ({ left, right }) => {
        const outer = [left, -right]
        const into = outer.filter((a) => a > 0).reduce((sum, a) => sum + a, 0)
        const out = -outer.filter((a) => a < 0).reduce((sum, a) => sum + a, 0)
        return Math.abs(into - out)
      },
    },
  ],
  cases: amps.flatMap((left) => amps.map((right) => ({ left, right }))),
  describe: ({ left, right }) => `${turn(left)} on the left and ${turn(right)} on the right`,

  law: {
    kind: 'Conservation of charge, seen as loops',
    plate: <span className="text-2xl font-semibold">current in = current out</span>,
    reached: (
      <>
        This is <strong>Kirchhoff’s current law</strong>, and here you never had to count anything at the junction. Each
        trip that arrives also leaves, because a loop has no ends.
      </>
    ),
  },
  match: [
    ['One round trip', 'One loop current'],
    ['Trips sharing a wire', 'Currents added, with direction'],
    ['A loop has no ends', 'Charge doesn’t pile up anywhere'],
  ],
  why: (
    <p>
      Any steady flow in a circuit can be split into round trips like these. Add as many as you like: each one balances
      every junction it passes, so the total does too. Engineers use this to solve big circuits and call it <strong>mesh analysis</strong>.
    </p>
  ),
  firstWay: 'The lesson stood at one fork and counted the charge arriving and leaving.',
  limits: (
    <p>
      The trips close only while the flow is steady. When charge is piling up, as on the plates of a capacitor, moving
      charge alone makes no closed loop. Charge is still conserved, but you have to count what is being stored.
    </p>
  ),
})

