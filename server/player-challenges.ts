import { isRecord } from './security.js'

const playerFields = ['athleteId', 'value', 'completed', 'proofImage', 'note', 'submittedAt'] as const
const serverFields = ['status', 'reviewedAt', 'awardedPoints', 'proofPath', 'runs'] as const

function same(left: unknown, right: unknown) {
  return JSON.stringify(left) === JSON.stringify(right)
}

export function preparePlayerChallenges(current: unknown, proposed: unknown, athleteId: number) {
  if (!Array.isArray(current) || !Array.isArray(proposed)) {
    return { current, proposed, restore: (value: unknown) => value }
  }
  const originalChallenges = current
  const metadata = new Map<number, { original: Record<string, unknown>, changed: boolean }>()
  const nextCurrent = current.map((challenge, index) => {
    const incoming = proposed[index]
    if (!isRecord(challenge) || !isRecord(incoming) || challenge.id !== incoming.id ||
        challenge.active !== incoming.active || !Array.isArray(challenge.entries) ||
        !Array.isArray(incoming.entries)) return challenge
    const original = challenge.entries.find(entry => isRecord(entry) && entry.athleteId === athleteId)
    const own = incoming.entries.find(entry => isRecord(entry) && entry.athleteId === athleteId)
    if (!isRecord(own)) return challenge
    for (const key of Object.keys(own)) {
      if (!playerFields.some(field => field === key) && !serverFields.some(field => field === key)) {
        throw new Error('Invalid challenge entry field.')
      }
    }
    for (const key of serverFields) {
      if (Object.hasOwn(own, key) && (!isRecord(original) || !same(own[key], original[key]))) {
        throw new Error('Players cannot change challenge review data.')
      }
    }
    const changed = !isRecord(original) || playerFields.some(key => !same(own[key], original[key]))
    if (challenge.active !== true && changed) throw new Error('This challenge is no longer active.')
    if (changed && isRecord(original) && Array.isArray(original.runs) && original.runs.length > 0) {
      throw new Error('Existing run entries cannot be replaced.')
    }
    if (typeof challenge.id === 'number') {
      metadata.set(challenge.id, { original: isRecord(original) ? original : {}, changed })
    }
    return challenge.active === true ? challenge : { ...challenge, active: true }
  })
  const nextProposed = proposed.map((challenge, index) => {
    const original = originalChallenges[index]
    if (!isRecord(challenge) || !isRecord(original) || !Array.isArray(challenge.entries) ||
        challenge.id !== original.id || challenge.active !== original.active) return challenge
    const entries = challenge.entries.map(entry => {
      if (!isRecord(entry) || entry.athleteId !== athleteId) return entry
      return Object.fromEntries(playerFields.filter(key => Object.hasOwn(entry, key)).map(key => [key, entry[key]]))
    })
    const hasOwn = entries.some(entry => isRecord(entry) && entry.athleteId === athleteId)
    return { ...challenge, ...(original.active !== true && hasOwn ? { active: true } : {}), entries }
  })

  function restore(value: unknown) {
    if (!Array.isArray(value)) return value
    return value.map((challenge, index) => {
      const original = originalChallenges[index]
      if (!isRecord(challenge) || !isRecord(original) || !Array.isArray(challenge.entries)) return challenge
      const info = typeof challenge.id === 'number' ? metadata.get(challenge.id) : undefined
      const entries = challenge.entries.map(entry => {
        if (!isRecord(entry) || entry.athleteId !== athleteId || !info) return entry
        if (info.changed) return { ...entry, status: 'pending' }
        return {
          ...entry,
          ...Object.fromEntries(serverFields.filter(key => Object.hasOwn(info.original, key))
            .map(key => [key, info.original[key]]))
        }
      })
      return { ...challenge, active: original.active, entries }
    })
  }
  return { current: nextCurrent, proposed: nextProposed, restore }
}
