import type { SeasonGoalMetric } from '@/types/goals'

export const SEASON_GOAL_METRICS: Array<{
  key: SeasonGoalMetric
  label: string
  noun: string
  icon: string
}> = [
  { key: 'goals', label: 'Bramki', noun: 'bramek', icon: '⚽' },
  { key: 'assists', label: 'Asysty', noun: 'asyst', icon: '👟' },
  { key: 'matches', label: 'Występy', noun: 'występów', icon: '🏟️' },
  { key: 'minutes', label: 'Minuty', noun: 'minut', icon: '⏱️' },
  { key: 'wins', label: 'Wygrane mecze', noun: 'wygranych meczów', icon: '🏆' },
  { key: 'cleanSheets', label: 'Czyste konta', noun: 'czystych kont', icon: '🧤' }
]
