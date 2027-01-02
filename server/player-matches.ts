import { isRecord } from './security.js'

const hiddenMatchFields = ['formation', 'setPieces', 'coachPrivateNote']
const hiddenStatFields = ['role', 'pitchSlotId', 'pitchRoleLabel', 'minutes']
const setPieceCategories = new Set(['corner-attack', 'corner-defense', 'free-kick', 'penalty', 'other'])

export function validMatchTactics(match: Record<string, unknown>) {
  if (match.hideLineup !== undefined && typeof match.hideLineup !== 'boolean') return false
  if (match.setPieces === undefined) return true
  if (!Array.isArray(match.setPieces) || match.setPieces.length > 30) return false
  const variantIds = new Set<string>()
  return match.setPieces.every(variant => {
    if (!isRecord(variant) || typeof variant.id !== 'string' || !variant.id || variant.id.length > 80 ||
        variantIds.has(variant.id) || typeof variant.name !== 'string' || variant.name.length > 80 ||
        typeof variant.category !== 'string' || !setPieceCategories.has(variant.category) ||
        (variant.goal !== undefined && variant.goal !== 'attack' && variant.goal !== 'defense') ||
        (variant.deliverySide !== undefined && variant.deliverySide !== 'left' && variant.deliverySide !== 'right') ||
        typeof variant.note !== 'string' || variant.note.length > 1000 ||
        !Array.isArray(variant.players) || variant.players.length > 100) return false
    variantIds.add(variant.id)
    const playerIds = new Set<number>()
    return variant.players.every(player => {
      if (!isRecord(player) || typeof player.athleteId !== 'number' || !Number.isSafeInteger(player.athleteId) ||
          playerIds.has(player.athleteId) || typeof player.x !== 'number' || !Number.isFinite(player.x) ||
          player.x < 0 || player.x > 100 || typeof player.y !== 'number' || !Number.isFinite(player.y) ||
          player.y < 0 || player.y > 100) return false
      playerIds.add(player.athleteId)
      return true
    })
  })
}

function withoutFields(record: Record<string, unknown>, fields: string[]) {
  return Object.fromEntries(Object.entries(record).filter(([key]) => !fields.includes(key)))
}

function restoreFields(original: Record<string, unknown>, proposed: Record<string, unknown>, fields: string[]) {
  if (fields.some(field => Object.hasOwn(proposed, field))) {
    throw new Error('A player cannot edit hidden match data.')
  }
  const restored: Record<string, unknown> = {}
  for (const key of Object.keys(original)) {
    if (fields.includes(key)) restored[key] = original[key]
    else if (Object.hasOwn(proposed, key)) restored[key] = proposed[key]
  }
  for (const key of Object.keys(proposed)) {
    if (!Object.hasOwn(restored, key)) restored[key] = proposed[key]
  }
  return restored
}

export function redactHiddenMatchLineups(matches: unknown[]) {
  return matches.map(match => {
    if (!isRecord(match) || match.hideLineup !== true) return match
    return {
      ...withoutFields(match, hiddenMatchFields),
      ...(Array.isArray(match.playerStats) ? {
        playerStats: match.playerStats.map(stat => isRecord(stat) ? withoutFields(stat, hiddenStatFields) : stat)
      } : {})
    }
  })
}

export function restoreHiddenMatchLineups(current: unknown, proposed: unknown) {
  if (!Array.isArray(current) || !Array.isArray(proposed)) return proposed
  return proposed.map((match, index) => {
    const original = current[index]
    if (!isRecord(match) || !isRecord(original) || original.id !== match.id || original.hideLineup !== true) return match
    const restored = restoreFields(original, match, hiddenMatchFields)
    if (Array.isArray(original.playerStats) && Array.isArray(match.playerStats)) {
      const originalStats = original.playerStats
      restored.playerStats = match.playerStats.map((stat, statIndex) => {
        const originalStat = originalStats[statIndex]
        if (!isRecord(stat) || !isRecord(originalStat) || originalStat.athleteId !== stat.athleteId) return stat
        return restoreFields(originalStat, stat, hiddenStatFields)
      })
    }
    return restored
  })
}
