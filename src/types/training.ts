export type TrainingPlayerAttendance = {
  athleteId: number
  present: boolean
  late?: boolean
  winner?: boolean
  coachEngagement?: number
  playerDeclared?: 'yes' | 'no'
  playerSelfEngagement?: number
  playerSelfNote?: string
}

export type TrainingNote = {
  id: number
  date: string
  time?: string
  title: string
  status?: 'planned' | 'completed'
  introPart?: string
  mainPart?: string
  closingPart?: string
  descriptivePlan?: string
  images?: string[]
  rating?: number
  comment?: string
  winningTeamEnabled?: boolean
  winningTeamLabel?: string
  attendance?: TrainingPlayerAttendance[]
}

export type PlayerTrainingWeekSurvey = {
  id: string
  athleteId: number
  weekStart: string
  weekEnd: string
  engagement: number
  note?: string
  submittedAt: string
}
