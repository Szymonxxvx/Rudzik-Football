export type ChallengeEntry = {
  athleteId: number
  value?: number
  completed: boolean
  proofImage?: string
  note?: string
  submittedAt: string
}

export type Challenge = {
  id: number
  title: string
  description?: string
  startDate: string
  endDate: string
  mode: 'metric' | 'completion'
  unit?: string
  direction?: 'higher' | 'lower'
  requirePhoto: boolean
  active: boolean
  entries: ChallengeEntry[]
}
