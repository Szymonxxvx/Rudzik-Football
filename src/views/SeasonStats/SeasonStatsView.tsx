import type { AppController } from '@/hooks/useAppController'

export function SeasonStatsView({ ctx }: { ctx: AppController }) {
  const { renderSeasonStatsTable, seasonMatchFilter, seasonShowPlayersWithoutAppearances, setSeasonMatchFilter, setSeasonShowPlayersWithoutAppearances } = ctx

  return (
    <section className="panel">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginBottom: 14 }}>
        <div>
          <h2>📈 Statystyki sezonu</h2>
          <p className="muted" style={{ fontSize: 13, margin: '4px 0 0' }}>
            Mecze, minuty, bramki, asysty, czyste konta i punkty (bramki + asysty).
          </p>
        </div>
        <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13 }}>
          <input
            type="checkbox"
            checked={seasonShowPlayersWithoutAppearances}
            onChange={e => setSeasonShowPlayersWithoutAppearances(e.target.checked)}
          />
          Pokaż zawodników bez występów
        </label>
      </div>

      <div className="subtabs-bar" style={{ marginBottom: 14 }}>
        {([
          { key: 'all', label: 'Wszystkie' },
          { key: 'league', label: 'Liga' },
          { key: 'friendly', label: 'Sparingi' }
        ] as const).map(filter => (
          <button
            key={filter.key}
            type="button"
            className={`subtab-btn ${seasonMatchFilter === filter.key ? 'active' : ''}`}
            onClick={() => setSeasonMatchFilter(filter.key)}
          >
            {filter.label}
          </button>
        ))}
      </div>

      {renderSeasonStatsTable(
        'points',
        seasonShowPlayersWithoutAppearances,
        seasonMatchFilter,
        true
      )}
    </section>
  )
}
