import { BeamScene } from '../../components/second-way/BeamScene'
import { Value } from '../../components/ui/Equation'
import { balanceOf, type Beam, boxBalance, BOX_WEIGHTS, matches } from '../../simulations/thevenin/beam'
import { erase } from './way'

const held = BOX_WEIGHTS.reduce((sum, { weight }) => sum + weight, 0)
const centre = balanceOf(BOX_WEIGHTS)
const added = [0, 2, 3, 6, 12, 1, 4, 5, 7, 8, 9, 10, 11]

export const BEAM_WAY = erase<Beam>({
  title: 'The balance beam',
  titles: ['One weight for two', 'Make them match', 'Where will it balance?', 'One weight is enough'],
  caption: 'The beams themselves weigh nothing. Each cord slides to where its beam hangs level.',
  Scene: BeamScene,
  still: true,
  size: { wide: { width: 1000, height: 690 }, tall: { width: 400, height: 470 } },
  controls: [
    { key: 'load', label: 'Add to both, at mark 0', unit: '', unitName: 'units of weight', min: 0, max: 12, step: 1 },
    { key: 'mark', label: 'Single weight: mark', unit: '', unitName: 'on the beam', min: 3, max: 18, step: 1 },
    { key: 'weight', label: 'Single weight: size', unit: '', unitName: 'units of weight', min: 1, max: 12, step: 1 },
  ],
  start: { load: 0, mark: 9, weight: 6 },

  wonder: {
    scene: { load: 0, mark: 0, weight: 0 },
    story: 'The top beam carries 4 units at mark 18 and 2 units at mark 0. It hangs level from mark 12. You may hang one weight on the empty beam below. Then a friend, who can’t see your weights, hangs more at mark 0 of both.',
    question: 'Could one weight behave exactly like the two, whatever your friend adds?',
    options: ['Yes, one weight can always do it', 'Only until something is added', 'No, two weights are never like one'],
    right: 0,
    answer: 'Yes. One weight can do it, for anything your friend adds. Only one place and one size will work, and finding them is your job.',
  },
  explore: {
    intro: 'Hang your single weight on the lower beam. The beams match when both cords line up.',
    goals: [
      { text: 'Match the beams with nothing added', met: (s) => s.load === 0 && matches(s) },
      { text: 'Add 3 or more, and match them again', met: (s) => s.load >= 3 && matches(s) },
      { text: 'Find the one weight that matches whatever you add', met: (s) => s.load > 0 && s.mark === centre && s.weight === held },
    ],
  },
  result: { name: 'Balance mark', unit: '', unitName: 'on the beam', max: 18, step: 1, of: ({ load }) => boxBalance(load) },
  jobs: [
    {
      scene: { load: 6, mark: 12, weight: 6 },
      question: 'Your weight is in place: 6 at mark 12. Your friend adds 6 at mark 0. Where do the beams balance now?',
      why: 'Equal weights at 12 and 0 balance halfway, at mark 6. With the single weight you can do it in your head.',
    },
    {
      scene: { load: 12, mark: 12, weight: 6 },
      question: 'Your friend adds 12 at mark 0 instead. Where now?',
      why: 'The added weight is twice as heavy, so the balance sits twice as close to it: mark 4.',
    },
  ],

  claims: [
    { text: 'The two weights act like their total, hung at the middle of the beam', predict: ({ load }) => (9 * held) / (held + load) },
    { text: 'Only the balance point matters, so even 1 unit at mark 12 would act the same', predict: ({ load }) => centre / (1 + load) },
    { text: 'The two weights act like their total, hung at their own balance point', predict: ({ load }) => (centre * held) / (held + load) },
  ],
  cases: added.map((load) => ({ load, mark: centre, weight: held })),
  describe: ({ load }) => (load === 0 ? 'nothing added' : `${load} added at mark 0`),

  law: {
    kind: 'The same equation, for weights and for circuits',
    plate: (
      <span className="text-xl leading-relaxed font-semibold">
        mark 12 is <Value q="V">12 V</Value>
        <br />6 units is 24 ÷ 6 = <Value q="R">4 Ω</Value>
      </span>
    ),
    reached: (
      <>
        The top beam is the sealed box from the lesson: 18 V behind 6 Ω, with 12 Ω across the terminals. Your single weight
        is its stand-in, one battery and one coil. That is <strong>Thevenin’s theorem</strong>.
      </>
    ),
  },
  match: [
    ['A mark on the beam', 'A voltage'],
    ['A weight: 24 ÷ ohms', 'How easily a coil passes current'],
    ['Where the beam balances', 'The voltage at the terminals'],
    ['Your friend’s weight at mark 0', 'The load you plug in'],
  ],
  why: (
    <p>
      Each coil pulls the terminals towards the voltage at its far end. A coil that passes current easily pulls harder, as
      a heavier weight does. The terminals settle where the pulls cancel, and that is how a beam finds its balance.
    </p>
  ),
  firstWay: 'The lesson measured the box under different loads and fitted a battery and a coil to the readings.',
  limits: (
    <p>
      The weights must stay the same while the beam moves. A tungsten coil resists more as it heats, so its weight would
      change with every load. Then no single weight can match them all.
    </p>
  ),
})
