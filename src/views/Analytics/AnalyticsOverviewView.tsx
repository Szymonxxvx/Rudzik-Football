import type { AppController } from '@/hooks/useAppController'

export function AnalyticsOverviewView({ ctx }: { ctx: AppController }) {
  const { completedMatchesOnly, physicalTests, setAnalyticsSection, technicalTests } = ctx

  return (
    <section className="panel">
      <h2>Analityka drużyny seniorów</h2>
      <div className="test-grid">
        <button className="category-card" onClick={() => setAnalyticsSection('matches')}>
          <div>
            <div className="category-icon">🏆</div>
            <div className="category-title">Mecze i Statystyki Sezonu</div>
            <div className="category-description">Minuty, bramki, asysty oraz czyste konta bramkarzy i obrońców.</div>
          </div>
          <div className="category-count">{completedMatchesOnly.length} meczów</div>
        </button>
        <button className="category-card" onClick={() => setAnalyticsSection('physical')}>
          <div>
            <div className="category-icon">🏃</div>
            <div className="category-title">Trening i testy fizyczne</div>
            <div className="category-description">Rankingi motoryczne i asymetria.</div>
          </div>
          <div className="category-count">{physicalTests.length} testów</div>
        </button>
        <button className="category-card" onClick={() => setAnalyticsSection('technical')}>
          <div>
            <div className="category-icon">⚽</div>
            <div className="category-title">Testy techniczne</div>
            <div className="category-description">Rankingi umiejętności technicznych.</div>
          </div>
          <div className="category-count">{technicalTests.length} testów</div>
        </button>
      </div>
    </section>
  )
}
