import { SEASON_GOAL_METRICS } from '@/constants/seasonGoals'
import type { SeasonGoal } from '@/types/goals'
import type { MatchRankingRow } from '@/types/match'

export function getSeasonGoalProgress(
  goal: SeasonGoal,
  stats: Pick<MatchRankingRow, 'goals' | 'assists' | 'matches' | 'minutes' | 'wins' | 'cleanSheets'>
) {
  return SEASON_GOAL_METRICS.flatMap(metric => {
    const target = goal[metric.key]
    if (typeof target !== 'number' || target <= 0) return []

    const current = stats[metric.key]
    return [{
      ...metric,
      target,
      current,
      remaining: Math.max(0, target - current),
      percentage: Math.min(100, Math.round((current / target) * 100))
    }]
  })
}
