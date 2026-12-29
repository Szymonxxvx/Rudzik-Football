export type WeeklyPlayerRating = {
  athleteId: number
  plannedSessions: number
  attendedSessions: number
  lateCount?: number
  latePenaltyPts?: number
  trainingWinsCount?: number
  trainingWinsPts?: number
  winterMode?: boolean
  gameScore?: number
  engagementScore?: number
  beyondScaleBonus?: number
  coachAdjustment: number
  finalRating: number
  displayRating?: number
  breakdown: {
    base: number
    attendancePts: number
    latePts?: number
    winPts?: number
    matchPts: number
    challengePts: number
    surveyPts: number
    coachPts: number
  }
  privateFeedback?: string
}

export type WeeklyRatingRecord = {
  id: number
  weekStart: string
  weekEnd: string
  label: string
  plannedSessions: number
  groupAverage: number
  entries: WeeklyPlayerRating[]
  updatedAt: string
}
