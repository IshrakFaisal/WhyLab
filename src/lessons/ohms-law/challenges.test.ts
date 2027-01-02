import { describe, expect, it } from 'vitest'
import { COIL_LENGTH, readBench } from '../../simulations/ohms-law/bench'
import { type ChallengeKind, checkChallenge, makeChallenge } from './challenges'

const KINDS: ChallengeKind[] = ['coil', 'cells', 'fuse']

describe('makeChallenge', () => {
  it.each(KINDS)('%s: every seed has a reachable answer that passes', (kind) => {
    for (let seed = 0; seed < 200; seed += 1) {
      const challenge = makeChallenge(kind, seed)
      const { cells, length } = challenge.answer
      expect(length).toBeGreaterThanOrEqual(COIL_LENGTH.min)
      expect(length).toBeLessThanOrEqual(COIL_LENGTH.max)
      expect((length / COIL_LENGTH.step) % 1).toBe(0)
      const current = readBench({ cells, length, closed: true, material: 'nichrome' }).current
      expect(checkChallenge(challenge, current, length)).toBe('solved')
    }
  })

  it.each(KINDS)('%s: the start position is not already the answer', (kind) => {
    for (let seed = 0; seed < 200; seed += 1) {
      const challenge = makeChallenge(kind, seed)
      expect(challenge.start).not.toEqual(challenge.answer)
    }
  })

  it('gives the same numbers for the same seed, and different ones across seeds', () => {
    expect(makeChallenge('coil', 7)).toEqual(makeChallenge('coil', 7))
    expect(new Set(Array.from({ length: 20 }, (_, seed) => makeChallenge('coil', seed).target)).size).toBeGreaterThan(4)
  })
})

describe('checkChallenge', () => {
  it('coil: 9 V and 1.5 A needs 6 cm', () => {
    const challenge = makeChallenge('coil', 0)
    expect(challenge).toMatchObject({ target: 1.5, answer: { cells: 6, length: 6 } })
    expect(checkChallenge(challenge, 9 / 5, 5)).toBe('too-high')
    expect(checkChallenge(challenge, 9 / 8, 8)).toBe('too-low')
  })

  it('fuse: blows above the limit, and a safe but longer coil is not the best answer', () => {
    const challenge = makeChallenge('fuse', 0)
    expect(challenge).toMatchObject({ target: 3, answer: { cells: 7, length: 3.5 } })
    expect(checkChallenge(challenge, 10.5 / 3, 3)).toBe('blown')
    expect(checkChallenge(challenge, 10.5 / 4, 4)).toBe('too-low')
    expect(checkChallenge(challenge, 10.5 / 3.5, 3.5)).toBe('solved')
  })
})
