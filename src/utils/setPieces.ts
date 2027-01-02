import type { Athlete } from '@/types/athlete'
import type { SetPieceVariant } from '@/types/match'

export type SetPieceZone = 'near' | 'center' | 'far'
export const setPieceZoneLabels: Record<SetPieceZone, string> = {
  near: 'Bliższy słupek',
  center: 'Środek bramki',
  far: 'Dalszy słupek'
}

export function getSetPieceTarget(variant: SetPieceVariant): 'attack' | 'defense' {
  if (variant.category === 'corner-attack') return 'attack'
  if (variant.category === 'corner-defense') return 'defense'
  return variant.goal ?? 'attack'
}

export function getSetPieceZonePosition(
  variant: SetPieceVariant,
  zone: SetPieceZone
) {
  const leftIsNear = (variant.deliverySide ?? 'left') === 'left'
  return {
    x: zone === 'center' ? 50 : (zone === 'near') === leftIsNear ? 17 : 83,
    y: getSetPieceTarget(variant) === 'attack' ? 7 : 93
  }
}

export function getSetPiecePlayerZone(
  variant: SetPieceVariant,
  position: { x: number, y: number }
): SetPieceZone | null {
  const nearTarget = getSetPieceTarget(variant) === 'attack' ? position.y <= 14 : position.y >= 86
  if (!nearTarget) return null
  if (position.x >= 100 / 3 && position.x <= 200 / 3) return 'center'
  const isLeft = position.x < 100 / 3
  return isLeft === ((variant.deliverySide ?? 'left') === 'left') ? 'near' : 'far'
}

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
