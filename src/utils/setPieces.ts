import type { Athlete } from '@/types/athlete'
import type { SetPieceVariant } from '@/types/match'

export function getSetPieceFocus(variant: SetPieceVariant): 'attack' | 'defense' | 'full' {
  if (variant.category === 'corner-attack') return 'attack'
  if (variant.category === 'corner-defense') return 'defense'
  if (variant.category === 'free-kick') return variant.goal ?? 'attack'
  return 'full'
}

export function getVisibleSetPiecePlayers(players: SetPieceVariant['players'], starters: Athlete[]) {
  const starterIds = new Set(starters.map(athlete => athlete.id))
  return players.filter(player => starterIds.has(player.athleteId))
}

export function getPitchSlotCandidates(
  athletes: Athlete[],
  drafts: Record<number, { played: boolean, role: 'starter' | 'bench' }>,
  currentHolderId?: number
) {
  return athletes.filter(athlete => {
    const isCurrentHolder = athlete.id === currentHolderId
    const draft = drafts[athlete.id]
    return (isCurrentHolder || !athlete.inactive) &&
      (isCurrentHolder || !draft?.played || draft.role !== 'starter')
  })
}
