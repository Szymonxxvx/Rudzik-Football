export function MatchMvpBadge({
  voteCount,
  isLeader,
  isSelected
}: {
  voteCount: number
  isLeader: boolean
  isSelected?: boolean
}) {
  return (
    <span
      className={`match-mvp-badge ${isLeader ? 'leader' : ''} ${isSelected ? 'selected' : ''}`}
      aria-label={`Głosy MVP: ${voteCount}`}
      title={`Głosy na MVP: ${voteCount}`}
    >
      👑 {voteCount}
    </span>
  )
}
