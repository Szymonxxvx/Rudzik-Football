export type SeasonGoalMetric = 'goals' | 'assists' | 'matches' | 'minutes' | 'wins' | 'cleanSheets'

export type SeasonGoal = { athleteId: number } & Partial<Record<SeasonGoalMetric, number>>

export type SeasonGoalDraft = Record<SeasonGoalMetric, string>
