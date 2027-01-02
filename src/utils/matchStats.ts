import { FORMATIONS } from '@/constants/formations'
import type { Athlete } from '@/types/athlete'
import type { MatchPlayerStat, MatchRecord, MatchScoreboardEntry } from '@/types/match'
import { getPositionOrder } from '@/utils/athletes'

export function redactHiddenLineupsForStorage(matches: MatchRecord[]): MatchRecord[] {
  return matches.map(match => {
    if (!match.hideLineup) return match
    const visible = { ...match, playerStats: match.playerStats.map(stat => {
      const item = { ...stat }
      delete item.role
      delete item.pitchSlotId
      delete item.pitchRoleLabel
      delete item.minutes
      return item
    }) }
    delete visible.formation
    delete visible.setPieces
    delete visible.coachPrivateNote
    return visible
  })
}

export function getSortedMatchPlayers(
  match: MatchRecord,
  athletes: Athlete[],
  includeMissingAthletes = false
): MatchScoreboardEntry[] {
  return match.playerStats
    .map(stat => {
      const athlete = athletes.find(item => item.id === stat.athleteId)
      if (athlete) return { athlete, stat }
      if (!includeMissingAthletes) return null
      return {
        athlete: {
          id: stat.athleteId,
          name: `Zawodnik ${stat.athleteId}`,
          position: '—'
        },
        stat
      }
    })
    .filter((entry): entry is MatchScoreboardEntry => entry !== null)
    .sort(
      (a, b) =>
        getPositionOrder(a.athlete.position) - getPositionOrder(b.athlete.position) ||
        a.athlete.name.localeCompare(b.athlete.name, 'pl')
    )
}

export function isRoundSummaryMatch(match: MatchRecord) {
  return Object.values(match)
    .filter((value): value is string => typeof value === 'string')
    .some(value => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().includes('podsumowanie rundy'))
}

export function getMatchLineup(
  match: MatchRecord,
  athletes: Athlete[],
  includeMissingAthletes = false
) {
  const formation = match.formation && FORMATIONS[match.formation] ? match.formation : '1-4-3-3'
  const slots = FORMATIONS[formation]
  const players = getSortedMatchPlayers(match, athletes, includeMissingAthletes)
  const starters = players.filter(
    ({ stat }) => stat.role === 'starter' || (!stat.role && (stat.minutes ?? 0) >= 45)
  )
  const bench = players.filter(player => !starters.includes(player))
  const startersBySlot: Record<string, MatchScoreboardEntry> = {}
  const unassignedStarters: MatchScoreboardEntry[] = []

  starters.forEach(player => {
    const slotId = player.stat.pitchSlotId
    if (slotId && slots.some(slot => slot.id === slotId) && !startersBySlot[slotId]) {
      startersBySlot[slotId] = player
    } else {
      unassignedStarters.push(player)
    }
  })

  const remainingSlots = slots.filter(slot => !startersBySlot[slot.id])
  unassignedStarters.forEach((player, index) => {
    const slot = remainingSlots[index]
    if (slot) startersBySlot[slot.id] = player
    else bench.push(player)
  })

  return { slots, startersBySlot, bench }
}

export function getMatchMvpVoteCounts(match: MatchRecord) {
  return (match.mvpVotes ?? []).reduce<Record<number, number>>((counts, vote) => {
    counts[vote.candidateAthleteId] = (counts[vote.candidateAthleteId] ?? 0) + 1
    return counts
  }, {})
}

export function getMatchMvpLeaders(
  players: MatchScoreboardEntry[],
  voteCounts: Record<number, number>
) {
  const maxVotes = players.reduce(
    (max, player) => Math.max(max, voteCounts[player.athlete.id] ?? 0),
    0
  )

  return {
    maxVotes,
    leaders:
      maxVotes > 0
        ? players.filter(player => (voteCounts[player.athlete.id] ?? 0) === maxVotes)
        : []
  }
}

export function getMatchPerformanceRating(stat: MatchPlayerStat, athlete: Athlete) {
  if (typeof stat.periodAverageRating === 'number' && Number.isFinite(stat.periodAverageRating)) {
    return Math.round(Math.min(10, Math.max(1, stat.periodAverageRating)) * 10) / 10
  }

  const isDefenderOrGoalkeeper =
    athlete.position === 'Bramkarz' || athlete.position === 'Obrońca'
  const goals = Math.max(0, Number(stat.goals) || 0)
  const assists = Math.max(0, Number(stat.assists) || 0)
  const minutes = Math.max(0, Number(stat.minutes) || 0)
  const gameRating = stat.coachMatchGameRating ?? 6
  const engagementRating = stat.coachMatchEngagementRating ?? 6
  const tacticalBonus = (stat.tacticalInstructions ?? []).reduce(
    (bonus, instruction) =>
      bonus +
      (instruction.status === 'done'
        ? 0.2
        : instruction.status === 'failed'
          ? -0.25
          : 0),
    0
  )

  let rating =
    6 +
    (gameRating - 6) * 0.25 +
    (engagementRating - 6) * 0.2 +
    (stat.coachMatchBeyondScaleBonus ?? 0) * 0.25 +
    goals * (isDefenderOrGoalkeeper ? 0.8 : 0.6) +
    assists * (isDefenderOrGoalkeeper ? 0.55 : 0.45) +
    tacticalBonus

  if (isDefenderOrGoalkeeper && stat.cleanSheet) {
    rating += minutes >= 45 ? 0.5 : 0.25
  }

  rating = Math.min(10, Math.max(1, rating))
  return Math.round(rating * 10) / 10
}

export function formatMatchSelfRating(value: unknown): string {
  const numericValue = typeof value === 'number' ? value : Number(value)
  if (!Number.isFinite(numericValue)) return '—'
  const clamped = Math.min(10, Math.max(1, Math.round(numericValue)))
  return `${clamped}/10`
}

export function getMatchScore(result: string): { team: number; opponent: number } | null {
  const parsed = result.trim().match(/^(\d+)\s*[:\-–—]\s*(\d+)$/)
  if (!parsed) return null
  return { team: Number(parsed[1]), opponent: Number(parsed[2]) }
}
