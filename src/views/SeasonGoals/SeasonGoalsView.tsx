import type { AppController } from '@/hooks/useAppController'
import { positions } from '@/constants/positions'
import type { PositionFilter } from '@/types/athlete'

export function SeasonGoalsView({ ctx }: { ctx: AppController }) {
  const { seasonGoalPositionFilter, seasonGoalSearch, seasonGoalStatusFilter, seasonGoalsCompletedCount, seasonGoalsWithProgress, setSeasonGoalPositionFilter, setSeasonGoalSearch, setSeasonGoalStatusFilter, visibleSeasonGoalsWithProgress } = ctx

  return (
    <section className="panel">
      <div style={{ marginBottom: 14 }}>
        <h2>🎯 Cele zawodników na sezon</h2>
        <p className="muted" style={{ fontSize: 13, margin: '4px 0 0' }}>
          Postępy liczone automatycznie na podstawie rozegranych meczów.
        </p>
      </div>
      <div className="season-goal-overview">
        <div><strong>{seasonGoalsWithProgress.length}</strong><span>Zawodnicy z celami</span></div>
        <div><strong>{seasonGoalsWithProgress.length - seasonGoalsCompletedCount}</strong><span>W trakcie</span></div>
        <div><strong>{seasonGoalsCompletedCount}</strong><span>Wszystkie cele osiągnięte</span></div>
      </div>
      {seasonGoalsWithProgress.length === 0 ? (
        <div className="empty-state">Zawodnicy nie zapisali jeszcze celów sezonowych.</div>
      ) : (
        <>
          <div className="season-goal-controls">
            <label className="season-goal-search">
              <span className="muted">Szukaj zawodnika</span>
              <input
                className="field"
                type="search"
                value={seasonGoalSearch}
                onChange={e => setSeasonGoalSearch(e.target.value)}
                placeholder="Wpisz imię lub nazwisko"
              />
            </label>
            <label className="season-goal-position">
              <span className="muted">Pozycja</span>
              <select
                className="field"
                value={seasonGoalPositionFilter}
                onChange={e => setSeasonGoalPositionFilter(e.target.value as PositionFilter)}
              >
                {(['Wszyscy', ...positions] as PositionFilter[]).map(position => (
                  <option key={position} value={position}>{position}</option>
                ))}
              </select>
            </label>
          </div>
          <div className="season-goal-filters" role="group" aria-label="Filtr realizacji celów">
            {([
              { key: 'all', label: 'Wszyscy', count: seasonGoalsWithProgress.length },
              {
                key: 'in-progress',
                label: 'W trakcie',
                count: seasonGoalsWithProgress.length - seasonGoalsCompletedCount
              },
              { key: 'completed', label: 'Zrealizowane', count: seasonGoalsCompletedCount }
            ] as const).map(filter => (
              <button
                key={filter.key}
                type="button"
                className={`season-goal-filter ${seasonGoalStatusFilter === filter.key ? 'selected' : ''}`}
                aria-pressed={seasonGoalStatusFilter === filter.key}
                onClick={() => setSeasonGoalStatusFilter(filter.key)}
              >
                {filter.label} <span>{filter.count}</span>
              </button>
            ))}
          </div>
          {visibleSeasonGoalsWithProgress.length === 0 ? (
            <div className="empty-state">Nie znaleziono zawodników dla wybranych filtrów.</div>
          ) : (
            <div className="season-goal-list">
              {visibleSeasonGoalsWithProgress.map(({ athlete, progress }) => {
                const completed = progress.filter(item => item.remaining === 0).length
                const overallProgress = Math.round(
                  progress.reduce((sum, item) => sum + item.percentage, 0) / progress.length
                )
                const allCompleted = completed === progress.length

                return (
                  <details key={athlete.id} className="season-goal-row">
                    <summary>
                      <div className="season-goal-row-identity">
                        <strong>{athlete.name}</strong>
                        <span>{athlete.position}</span>
                      </div>
                      <div className="season-goal-row-status">
                        <span className={`season-goal-status ${allCompleted ? 'completed' : ''}`}>
                          {allCompleted ? 'Zrealizowane' : `${completed}/${progress.length} celów`}
                        </span>
                        <div className="season-goal-overall-progress">
                          <div><span style={{ width: `${overallProgress}%` }} /></div>
                          <strong>{overallProgress}%</strong>
                        </div>
                      </div>
                    </summary>
                    <div className="season-goal-metrics">
                      {progress.map(item => (
                        <div key={item.key} className="season-goal-metric">
                          <div className="season-goal-metric-heading">
                            <strong>{item.icon} {item.label}</strong>
                            <span>{item.current} / {item.target}</span>
                          </div>
                          <div
                            role="progressbar"
                            aria-label={`${item.label}: ${athlete.name}`}
                            aria-valuemin={0}
                            aria-valuemax={item.target}
                            aria-valuenow={Math.min(item.current, item.target)}
                            className="season-goal-progress"
                          >
                            <div
                              className={item.remaining === 0 ? 'completed' : ''}
                              style={{ width: `${item.percentage}%` }}
                            />
                          </div>
                          <div className={`season-goal-remaining ${item.remaining === 0 ? 'completed' : ''}`}>
                            {item.remaining === 0
                              ? 'Cel osiągnięty!'
                              : `Brakuje ${item.remaining} ${item.noun} do celu`}
                          </div>
                        </div>
                      ))}
                    </div>
                  </details>
                )
              })}
            </div>
          )}
        </>
      )}
    </section>
  )
}
