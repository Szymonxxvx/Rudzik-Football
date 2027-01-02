import type { RastResult } from '@/utils/rast'

export type AvatarBodyPart = 'chest' | 'backShoulders' | 'arms' | 'core' | 'leftLeg' | 'rightLeg'

export type TestBodyPart = AvatarBodyPart | 'bothLegs'

export type GoalBodyPart = 'head' | 'leftLeg' | 'rightLeg'

export type SportTestCategory = 'speed' | 'strength' | 'asymmetry'

export type TestCategoryFilter = 'all' | SportTestCategory

export type SportTest = {
  id: number
  name: string
  description?: string
  unit: string
  direction: 'higher' | 'lower'
  type: 'single' | 'bilateral'
  teamNorm?: number
  category?: SportTestCategory | 'physical' | 'technical'
  allowPlayerEntry?: boolean
  bodyPart?: TestBodyPart
  legTarget?: 'leftLeg' | 'rightLeg' | 'bothLegs'
  template?: 'rast'
}

export type Measurement = {
  id: number
  athleteId: number
  testId: number
  date: string
  attempts: number[]
  leftAttempts: number[]
  rightAttempts: number[]
  enteredByPlayer?: boolean
  playerComment?: string
  playerCommentUpdatedAt?: string
  rast?: RastResult
}

export type IndividualNorms = Record<string, number>

export type AsymmetrySettings = {
  greenMax: number
  yellowMax: number
}

export type RankingRow = {
  athleteId: number
  athleteName: string
  value: number
  place: number
  gap: number | null
  proofImage?: string
  note?: string
}

export type PlayerTestSummary =
  | {
      kind: 'single'
      test: SportTest
      latestDate: string | null
      bestValue: number | null
      norm: number | undefined
      place: number | null
      totalParticipants: number
      gapToAhead: number | null
      lastEnteredByPlayer?: boolean
    }
  | {
      kind: 'bilateral'
      test: SportTest
      latestDate: string | null
      leftBest: number | null
      rightBest: number | null
      asymmetryBest: number | null
      norm: number | undefined
      leftPlace: number | null
      rightPlace: number | null
      asymPlace: number | null
      totalParticipants: number
      lastEnteredByPlayer?: boolean
    }
