import type { Athlete } from '@/types/athlete'
import type { MatchPlayerStat } from '@/types/match'
import { getTrainingRatingStyle } from '@/utils/formScore'
import { getMatchPerformanceRating } from '@/utils/matchStats'

export function MatchStatsLine({ athlete, stat }: { athlete: Athlete; stat: MatchPlayerStat }) {
  const rating = getMatchPerformanceRating(stat, athlete)
  const ratingStyle = getTrainingRatingStyle(rating)

  return (
    <div className="match-player-stats">
      <span>{stat.minutes ?? 0}&apos;</span>
      <span>⚽ {stat.goals}</span>
      <span>👟 {stat.assists}</span>
      <span
        className="match-player-rating"
        style={{
          color: ratingStyle.color,
          background: ratingStyle.bg,
          borderColor: ratingStyle.border
        }}
        title={`Ocena występu: ${rating.toFixed(1)}/10`}
      >
        {rating.toFixed(1)}
      </span>
    </div>
  )
}
