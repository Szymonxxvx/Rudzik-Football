import type { AppController } from '@/hooks/useAppController'
import { ReturnToPlayNotice } from '@/views/ReturnToPlay/ReturnToPlay'
import { getChallengeParticipation } from '@/utils/challengeParticipation'

export function DashboardView({ ctx }: { ctx: AppController }) {
  const { activeAthletes, completedMatchesOnly, featuredChallenge, injuredAthletes, openPlayerPortal, overallGroupAverage, returnToPlay, seasonGoalsWithProgress, setActive, setMatchesSubTab, setSelectedAthlete, setShowReturnToPlay, setTestCategoryView, totalTeamCleanSheets } = ctx
  const challengeParticipation = getChallengeParticipation(activeAthletes, featuredChallenge?.entries ?? [])

  return (
    <>
      <section className="dashboard-welcome">
        <div className="eyebrow">WITAJ W RUDZIK FOOTBALL</div>
        <h2>Kontroluj formę i statystyki kadry seniorów.</h2>
        <p style={{ margin: 0 }}>
          Planuj terminy w kalendarzu drużyny, ustawiaj pierwszą 11 i ławkę rezerwowych na boisku taktycznym oraz monitoruj formę w skali 0–100 pkt.
        </p>
      </section>

      {featuredChallenge && (
        <div className="challenge-banner">
          <div>
            <div className="eyebrow" style={{ color: '#fdba74' }}>
              🔥 AKTUALNE WYZWANIE ({featuredChallenge.startDate} – {featuredChallenge.endDate})
            </div>
            <h3 style={{ margin: '6px 0 4px', fontSize: 19 }}>{featuredChallenge.title}</h3>
            <div className="muted" style={{ fontSize: 13 }}>
              Ukończyło / zgłosiło: <strong style={{ color: '#ffffff' }}>{challengeParticipation.completed} / {challengeParticipation.total}</strong> zawodników
            </div>
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button
              className="primary"
              onClick={() => openPlayerPortal('challenge', featuredChallenge.id)}
            >
              📱 Otwórz dla zawodnika
            </button>
            <button
              className="secondary"
              onClick={() => setActive('Wyzwania')}
            >
              Zobacz ranking →
            </button>
          </div>
        </div>
      )}

      <div className="dashboard-grid">
        <div className="stat-card">
          <div className="stat-icon">👥</div>
          <div className="stat-label">Kadra zawodników</div>
          <div className="stat-number" style={{ color: '#ffffff' }}>{activeAthletes.length}</div>
        </div>
        <div className="stat-card">
          <div className="stat-icon">🩹</div>
          <div className="stat-label">Kontuzjowani zawodnicy</div>
          <div className="stat-number">{returnToPlay.loaded && !returnToPlay.error ? injuredAthletes : '—'}</div>
        </div>
        <div className="stat-card">
          <div className="stat-icon">⭐</div>
          <div className="stat-label">Średnia Forma Ogólna Grupy</div>
          <div className="stat-number">
            {overallGroupAverage !== null ? `${overallGroupAverage} pkt` : '—'}
          </div>
          <ReturnToPlayNotice store={returnToPlay} />
        </div>
        <div className="stat-card">
          <div className="stat-icon">🏆</div>
          <div className="stat-label">Rozegrane mecze</div>
          <div className="stat-number" style={{ color: '#ffffff' }}>{completedMatchesOnly.length}</div>
        </div>
        <div className="stat-card">
          <div className="stat-icon">🧤</div>
          <div className="stat-label">Czyste konta drużyny</div>
          <div className="stat-number">{totalTeamCleanSheets}</div>
        </div>
      </div>

      <h2 className="section-title">SZYBKI DOSTĘP</h2>
      <div className="quick-grid">
        <button className="quick-card" onClick={() => setActive('Kalendarz')}>
          <div className="quick-icon">📅</div>
          <div className="quick-title">Kalendarz drużyny</div>
          <div className="quick-description">Wpisuj mecze, treningi i odprawy widoczne dla Ciebie i zawodników.</div>
        </button>
        <button className="quick-card" onClick={() => {
          setActive('Mecze')
          setMatchesSubTab('list')
        }}>
          <div className="quick-icon">🏆</div>
          <div className="quick-title">Mecze i Boisko taktyczne</div>
          <div className="quick-description">Ustaw pierwszą 11, ławkę rezerwowych i przypisz zadania meczowe.</div>
        </button>
        <button className="quick-card" onClick={() => setActive('Forma zawodników')}>
          <div className="quick-icon">⭐</div>
          <div className="quick-title">Forma zawodników</div>
          <div className="quick-description">Skala 0–100 pkt (baza 50), tryb zimowy, wygrane treningi 👑 i poprz. runda.</div>
        </button>
        <button className="quick-card" onClick={() => setActive('Treningi')}>
          <div className="quick-icon">⚽</div>
          <div className="quick-title">Treningi</div>
          <div className="quick-description">Konspekty ze zdjęciami dla graczy, wygrana drużyna 👑 i oceny.</div>
        </button>
        <button className="quick-card" onClick={() => setActive('Statystyki sezonu')}>
          <div className="quick-icon">📈</div>
          <div className="quick-title">Statystyki sezonu</div>
          <div className="quick-description">Minuty na boisku, bramki, asysty oraz czyste konta bramkarzy i obrońców.</div>
        </button>
        <button className="quick-card" onClick={() => setActive('Zawodnicy')}>
          <div className="quick-icon">👥</div>
          <div className="quick-title">Zawodnicy {returnToPlay.loaded && !returnToPlay.error && <span className="rtp-badge">🩹 {injuredAthletes}</span>}</div>
          <div className="quick-description">Zarządzaj kadrą seniorów, ich PIN-ami oraz profilami.</div>
        </button>
        <button className="quick-card" onClick={() => { setSelectedAthlete(null); setActive('Zawodnicy'); setShowReturnToPlay(true) }}>
          <div className="quick-icon">🩹</div>
          <div className="quick-title">Kontuzje i powrót do gry</div>
          <div className="quick-description">Historia urazów i indywidualne plany powrotu.</div>
        </button>
        <button className="quick-card" onClick={() => {
          setActive('Testy sportowe')
          setTestCategoryView('all')
        }}>
          <div className="quick-icon">📋</div>
          <div className="quick-title">Testy sportowe</div>
          <div className="quick-description">Twórz testy (również do samodzielnego wpisu przez graczy) i normy.</div>
        </button>
        <button className="quick-card" onClick={() => setActive('Wyzwania')}>
          <div className="quick-icon">🔥</div>
          <div className="quick-title">Wyzwania</div>
          <div className="quick-description">Wyzwania drużynowe i okresowe dla zawodników.</div>
        </button>
        {seasonGoalsWithProgress.length > 0 && (
          <button className="quick-card" onClick={() => setActive('Cele zawodników')}>
            <div className="quick-icon">🎯</div>
            <div className="quick-title">Cele zawodników</div>
            <div className="quick-description">
              Cele sezonowe ustawiło {seasonGoalsWithProgress.length} zawodników. Zobacz ich postępy.
            </div>
          </button>
        )}
        <button className="quick-card" onClick={() => setActive('Transfery')}>
          <div className="quick-icon">🔄</div>
          <div className="quick-title">Transfery</div>
          <div className="quick-description">Zarządzaj przyjściami i odejściami.<br />Planuj potrzeby kadrowe.</div>
        </button>
      </div>
    </>
  )
}
