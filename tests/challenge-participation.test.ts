import { expect, test } from 'vitest'
import { getChallengeParticipation } from '../src/utils/challengeParticipation'
import type { Athlete } from '../src/types/athlete'
import type { ChallengeEntry } from '../src/types/challenge'

test('counts distinct active squad members, not inactive or missing profiles', () => {
  const athletes: Athlete[] = [
    { id: 1, name: 'A', position: 'Napastnik' },
    { id: 2, name: 'B', position: 'Bramkarz' },
    { id: 3, name: 'C', position: 'Obrońca', inactive: true }
  ]
  const entries: ChallengeEntry[] = [1, 1, 3, 4].map(athleteId => ({
    athleteId, completed: true, submittedAt: '2027-01-01'
  }))
  expect(getChallengeParticipation(athletes, entries)).toEqual({ completed: 1, total: 2 })
  expect(getChallengeParticipation([], entries)).toEqual({ completed: 0, total: 0 })
})
