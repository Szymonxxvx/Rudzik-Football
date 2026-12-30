import type { AppController } from '@/hooks/useAppController'

export function AnalyticsSectionView({ ctx }: { ctx: AppController }) {
  const { analyticsSection, getRankingRows, physicalTests, renderRankingTable, renderSeasonStatsTable, setAnalyticsSection, technicalTests } = ctx

  return (
    <>
      <div style={{ marginBottom: 18 }}>
        <button className="secondary" onClick={() => setAnalyticsSection(null)}>
          ← Wróć do kategorii analityki
        </button>
      </div>

      {analyticsSection === 'matches' && (
        <section className="panel">
          <h2>🏆 Statystyki sezonu i klasyfikacja kanadyjska</h2>
          {renderSeasonStatsTable('points', false)}
        </section>
      )}

      {(analyticsSection === 'physical' || analyticsSection === 'technical') && (
        <section className="panel">
          <h2>{analyticsSection === 'physical' ? '🏃 Testy fizyczne' : '⚽ Testy techniczne'}</h2>
          {(analyticsSection === 'physical' ? physicalTests : technicalTests).map(test => (
            <div key={test.id} style={{ marginTop: 20 }}>
              <h3>{test.name}</h3>
              {test.type === 'single'
                ? renderRankingTable('Ranking', getRankingRows(test, 'single'), test.unit)
                : (
                  <>
                    {renderRankingTable('Lewa strona', getRankingRows(test, 'left'), test.unit)}
                    {renderRankingTable('Prawa strona', getRankingRows(test, 'right'), test.unit)}
                    {renderRankingTable('Najmniejsza asymetria', getRankingRows(test, 'asymmetry'), '%')}
                  </>
                )}
            </div>
          ))}
        </section>
      )}
    </>
  )
}
