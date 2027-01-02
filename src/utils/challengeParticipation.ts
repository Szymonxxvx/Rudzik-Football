import type { Athlete } from '@/types/athlete'
import type { ChallengeEntry } from '@/types/challenge'

export function getChallengeParticipation(athletes: Athlete[], entries: ChallengeEntry[]) {
  const activeIds = new Set(athletes.filter(athlete => !athlete.inactive).map(athlete => athlete.id))
  const participatingIds = new Set(entries.filter(entry => activeIds.has(entry.athleteId)).map(entry => entry.athleteId))
  return { completed: participatingIds.size, total: activeIds.size }
}
