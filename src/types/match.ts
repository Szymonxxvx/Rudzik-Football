import type { Athlete } from '@/types/athlete'
import type { GoalBodyPart } from '@/types/test'

export type TacticalInstruction = {
  id: string
  text: string
  status: 'pending' | 'done' | 'failed'
}

export type MatchPlayerStat = {
  athleteId: number
  role?: 'starter' | 'bench'
  pitchSlotId?: string
  pitchRoleLabel?: string
  minutes?: number
  goals: number
  goalBodyParts?: Array<GoalBodyPart | null>
  assists: number
  cleanSheet?: boolean
  engagement?: number
  gameRating?: number
  fatigue?: number
  playerNote?: string
  coachMatchGameRating?: number
  coachMatchEngagementRating?: number
  coachMatchBeyondScaleBonus?: number
  periodAverageRating?: number
  periodRatingSamples?: number
  periodCleanSheets?: number
  coachMatchPlayerNote?: string
  tacticalInstructions?: TacticalInstruction[]
  showTacticalToPlayer?: boolean
}

export type MatchMvpVote = {
  voterAthleteId: number
  candidateAthleteId: number
  changeCount?: number
}

export type SetPieceVariant = {
  id: string
  name: string
  category: 'corner-attack' | 'corner-defense' | 'free-kick' | 'penalty' | 'other'
  goal?: 'attack' | 'defense'
  deliverySide?: 'left' | 'right'
  note: string
  players: Array<{ athleteId: number, x: number, y: number }>
}

export type MatchRecord = {
  id: number
  date: string
  time?: string
  meetingTime?: string
  location?: string
  description?: string
  matchType?: 'league' | 'friendly'
  opponent: string
  result: string
  formation?: string
  hideLineup?: boolean
  setPieces?: SetPieceVariant[]
  status?: 'planned' | 'completed'
  coachPrivateNote?: string
  periodAverageRating?: number
  periodRatingSamples?: number
  mvpVotes?: MatchMvpVote[]
  playerStats: MatchPlayerStat[]
}

export type MatchPeriodSummaryDraft = {
  startDate: string
  endDate: string
  formation: string
  sourceMatchCount: number
  scoredMatchesCount: number
  averageRating: number | null
  ratingSamples: number
  playerStats: MatchPlayerStat[]
}

export type MatchScoreboardEntry = {
  athlete: Athlete
  stat: MatchPlayerStat
}

export type MatchRankingRow = {
  athleteId: number
  athleteName: string
  position: string
  matches: number
  minutes: number
  goals: number
  assists: number
  wins: number
  cleanSheets: number
  points: number
  per90: number
  avgEngagement: number | null
  avgFatigue: number | null
  place: number
}

export type SeasonMatchStatDraft = {
  included: boolean
  minutes: string
  goals: string
  assists: string
  cleanSheet: boolean
}

export type FormationSlot = {
  id: string
  label: string
  x: number
  y: number
}
