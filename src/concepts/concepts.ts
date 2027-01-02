export type Level = 'Basic' | 'Intermediate' | 'Advanced' | 'Beyond circuits'
export type ConceptId = 'ohms-law' | 'kcl' | 'kvl' | 'thevenin' | 'norton' | 'dijkstra' | 'momentum' | 'newton-raphson' | 'greedy'

/** Most puzzles end in a law. Some end in a method, a fixed set of steps. */
export type Noun = 'law' | 'method'

/** Concepts that have a working lab, from basic to advanced. */
export const CONCEPTS: readonly {
  id: ConceptId
  /** The opening puzzle. Shown before the law, which is named only once the lesson is finished. */
  title: string
  puzzle: string
  law: string
  noun?: Noun
  level: Level
}[] = [
  {
    id: 'ohms-law',
    title: 'One battery, two coils',
    puzzle: 'Same wire, same battery. Only one of these coils will glow. Which one, and why?',
    law: "Ohm's law",
    level: 'Basic',
  },
  {
    id: 'kcl',
    title: 'A second coil joins in',
    puzzle: 'One coil is glowing. Connect an identical one beside it. Does the first coil dim?',
    law: "Kirchhoff's current law",
    level: 'Intermediate',
  },
  {
    id: 'kvl',
    title: 'The dead circuit',
    puzzle: 'The switch is open and nothing flows. Every coil reads 0 V. So where did the battery’s 12 volts go?',
    law: "Kirchhoff's voltage law",
    level: 'Intermediate',
  },
  {
    id: 'thevenin',
    title: 'Two sealed boxes',
    puzzle: 'One hides an 18 V battery and two coils, the other a weaker battery and one. Can you tell them apart from outside?',
    law: "Thevenin's theorem",
    level: 'Advanced',
  },
  {
    id: 'norton',
    title: 'A wire across the box',
    puzzle: '1 A goes round inside this box with nothing plugged in. Join its terminals with plain wire. How much will the wire carry?',
    law: "Norton's theorem",
    level: 'Advanced',
  },
  {
    id: 'dijkstra',
    title: 'Twenty-one routes',
    puzzle: 'A van must reach town G, and 21 routes lead there. One is the cheapest. Can you be sure which, without checking them all?',
    law: "Dijkstra's algorithm",
    noun: 'method',
    level: 'Beyond circuits',
  },
  {
    id: 'momentum',
    title: 'Two ways to crash',
    puzzle: 'Two identical carts crash. With putty they stick and roll on at half the speed. With a spring, one stops dead. Something is the same in both. What?',
    law: 'conservation of momentum',
    level: 'Beyond circuits',
  },
  {
    id: 'newton-raphson',
    title: 'Hunting for √2',
    puzzle: 'No fraction, times itself, makes exactly 2. Yet four straight lines find the number that does, to eleven decimals. How can a straight line know?',
    law: 'the Newton–Raphson method',
    noun: 'method',
    level: 'Beyond circuits',
  },
  {
    id: 'greedy',
    title: 'Biggest coin first',
    puzzle: 'A machine has coins of 4, 3 and 1. It always pays the biggest coin that fits, so 6 takes three coins. Is that the fewest?',
    law: 'the greedy algorithm',
    noun: 'method',
    level: 'Beyond circuits',
  },
]

/** What the puzzles at each level are about. */
export const LEVELS: Record<Level, string> = {
  Basic: 'One part at a time.',
  Intermediate: 'How the parts of a circuit share.',
  Advanced: 'Whole circuits at once.',
  'Beyond circuits': 'The same way of thinking, in computer science, physics and mathematics.',
}

export const conceptOf = (id: ConceptId) => CONCEPTS.find((c) => c.id === id)!
export const nounOf = (id: ConceptId): Noun => conceptOf(id).noun ?? 'law'
/** Its place on the map, counted from 1. */
export const numberOf = (id: ConceptId) => CONCEPTS.findIndex((c) => c.id === id) + 1

export const PLANNED = ['Hooke’s law', 'Central limit theorem']
