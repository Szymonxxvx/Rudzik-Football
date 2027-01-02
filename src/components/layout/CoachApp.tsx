import { Suspense, lazy } from 'react'
import { DashboardView } from '@/views/Dashboard/DashboardView'
import { TransfersView } from '@/views/Transfers/TransfersView'
import { SeasonStatsView } from '@/views/SeasonStats/SeasonStatsView'
import { SeasonGoalsView } from '@/views/SeasonGoals/SeasonGoalsView'
import { ChallengesView } from '@/views/Challenges/ChallengesView'
import { PlayersListView } from '@/views/Players/PlayersListView'
import { SettingsView } from '@/views/Settings/SettingsView'
import { AnalyticsOverviewView } from '@/views/Analytics/AnalyticsOverviewView'
import { AnalyticsSectionView } from '@/views/Analytics/AnalyticsSectionView'
import { FeedbackView } from '@/views/Feedback/FeedbackView'
import { COACH_CSS } from '@/styles/coachAppCss'
import type { AppController } from '@/hooks/useAppController'
import { menu, menuIcons } from '@/constants/menu'
import { positions } from '@/constants/positions'
import type { PositionFilter } from '@/types/athlete'
import { formatMatchSelfRating, getMatchPerformanceRating, getSortedMatchPlayers } from '@/utils/matchStats'

const MatchesView = lazy(() => import('@/views/Matches/MatchesView').then(m => ({ default: m.MatchesView })))
const FormView = lazy(() => import('@/views/Form/FormView').then(m => ({ default: m.FormView })))
const TrainingsView = lazy(() => import('@/views/Trainings/TrainingsView').then(m => ({ default: m.TrainingsView })))
const PlayerProfileView = lazy(() => import('@/views/Players/PlayerProfileView').then(m => ({ default: m.PlayerProfileView })))
const SportTestsView = lazy(() => import('@/views/SportTests/SportTestsView').then(m => ({ default: m.SportTestsView })))

export function CoachApp({ ctx }: { ctx: AppController }) {
  const { active, activeAthletes, analyticsSection, athletePositionFilter, athletes, closeSeasonStatsEditor, cloudErrorMsg, cloudPushFailed, cloudStatus, getPageTitle, injuredAthletes, lockCoachPanel, matches, matchesSubTab, openPlayerPortal, openStatsConsentInfo, postMatchCommentDraft, postMatchCommentTarget, previewImage, pullFromCloud, renderSharedMonthCalendar, renderStatsConsentModal, renderToast, returnToPlay, savePostMatchComment, saveSeasonStatsEditor, seasonStatsDrafts, seasonStatsEditorAthleteId, selectedAthlete, setActive, setAnalyticsSection, setAthletePositionFilter, setCloudRetry, setPostMatchCommentDraft, setPostMatchCommentTarget, setPreviewImage, setSelectedAthlete, setTestCategoryView, skipNextCloudPush, trainingCoachTab, updateSeasonStatsDraft } = ctx

  return (
    <div className="app-shell">
      <style>{COACH_CSS}</style>

      {previewImage && (
        <div className="lightbox-overlay" onClick={() => setPreviewImage(null)}>
          <img src={previewImage} alt="Podgląd zdjęcia" className="lightbox-img" />
        </div>
      )}

      <div className="layout">
        <aside className="sidebar">
          <div className="brand">
            RUDZIK<span className="brand-accent"> FOOTBALL</span>
          </div>
          <div className="brand-subtitle">SENIOR PERFORMANCE SYSTEM</div>
          <div className="menu-label">MENU GŁÓWNE</div>

          <nav className="menu">
            {menu.map(item => (
              <button
                key={item}
                className={`nav-item ${active === item ? 'active' : ''}`}
                onClick={() => {
                  setActive(item)
                  setSelectedAthlete(null)
                  if (item !== 'Testy sportowe') setTestCategoryView('all')
                  if (item !== 'Analityka') setAnalyticsSection(null)
                }}
              >
                <span className="nav-icon">{menuIcons[item]}</span>
                {item}
                {item === 'Zawodnicy' && (
                  <>
                    <span className="badge" title="Aktywni zawodnicy w kadrze" style={{ margin: '0 0 0 auto' }}>{activeAthletes.length}</span>
                    {returnToPlay.loaded && !returnToPlay.error && injuredAthletes > 0 && (
                      <span className="rtp-badge" title="Kontuzjowani zawodnicy">🩹 {injuredAthletes}</span>
                    )}
                  </>
                )}
              </button>
            ))}
          </nav>

          <div className="sidebar-footer">
            RUDZIK FOOTBALL<br />
            <span style={{ color: '#f97316' }}>Cloud Sync • Supabase</span><br />
            Kadra Seniorów
          </div>
        </aside>

        <main className="content">
          <header className="topbar">
            <div>
              <div className="eyebrow">
                PANEL TRENERA • RUDZIK FOOTBALL
                {cloudStatus === 'synced' && (
                  <span className="cloud-pill cloud-synced">☁️ Chmura połączona</span>
                )}
                {cloudStatus === 'saving' && (
                  <span className="cloud-pill cloud-saving">⏳ Zapisywanie...</span>
                )}
                {cloudStatus === 'loading' && (
                  <span className="cloud-pill cloud-loading">⏳ Łączenie z chmurą...</span>
                )}
                {cloudStatus === 'error' && (
                  <span className="cloud-pill cloud-error" title={cloudErrorMsg}>
                    ⚠️ Błąd chmury
                  </span>
                )}
              </div>
              <h1 className="page-title">{getPageTitle()}</h1>
              <div className="muted" style={{ fontSize: 13 }}>
                Zarządzaj kadrą seniorów, planuj kalendarz i ustawiaj skład taktyczny na mecze.
              </div>
              {!selectedAthlete &&
                (
                  ['Statystyki sezonu', 'Forma zawodników', 'Wyzwania', 'Zawodnicy', 'Testy sportowe', 'Analityka'].includes(active) ||
                  (active === 'Mecze' && matchesSubTab === 'builder') ||
                  (active === 'Treningi' && trainingCoachTab === 'manage')
                ) && (
                  <div style={{ marginTop: 12 }}>
                    <div className="small-label" style={{ marginBottom: 6 }}>
                      Filtr pozycji · dotyczy widoku list
                    </div>
                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                      {(['Wszyscy', ...positions] as PositionFilter[]).map(positionOption => {
                        const count =
                          positionOption === 'Wszyscy'
                            ? activeAthletes.length
                            : activeAthletes.filter(athlete => athlete.position === positionOption).length

                        return (
                          <button
                            key={positionOption}
                            type="button"
                            className={`subtab-btn ${athletePositionFilter === positionOption ? 'active' : ''}`}
                            style={{ padding: '6px 9px', fontSize: 11 }}
                            aria-pressed={athletePositionFilter === positionOption}
                            onClick={() => setAthletePositionFilter(positionOption)}
                          >
                            {positionOption} <span style={{ opacity: 0.7 }}>({count})</span>
                          </button>
                        )
                      })}
                    </div>
                    <div className="muted" style={{ fontSize: 10, marginTop: 4 }}>
                      Filtrowanie nie zmienia zapisanych danych ani obliczeń.
                    </div>
                  </div>
                )}
            </div>

            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <button
                className="secondary"
                onClick={() => openPlayerPortal('calendar')}
              >
                📱 Widok zawodnika
              </button>
              <button
                className="secondary"
                onClick={lockCoachPanel}
              >
                🔒 Zablokuj panel
              </button>
            </div>
          </header>

          {cloudStatus === 'error' && (
            <div style={{
              background: '#48232c',
              border: '1px solid #783743',
              color: '#fecaca',
              padding: 14,
              borderRadius: 12,
              marginBottom: 20,
              fontSize: 13
            }}>
              <strong>⚠️ Błąd synchronizacji z Supabase:</strong> {cloudErrorMsg || 'Sprawdź połączenie z bazą.'}
              <button
                type="button"
                className="secondary"
                style={{ marginLeft: 12, padding: '5px 10px', fontSize: 12 }}
                onClick={() => {
                  if (cloudPushFailed.current) {
                    skipNextCloudPush.current = false
                    setCloudRetry(current => current + 1)
                  }
                  else void pullFromCloud()
                }}
              >
                Spróbuj ponownie
              </button>
            </div>
          )}

          {active === 'Dashboard' && <DashboardView ctx={ctx} />}
          {active === 'Odpowiedzi' && <FeedbackView ctx={ctx} />}

          {active === 'Kalendarz' && renderSharedMonthCalendar(true)}

          {active === 'Transfery' && <TransfersView ctx={ctx} />}

          {active === 'Statystyki sezonu' && <SeasonStatsView ctx={ctx} />}

          {active === 'Cele zawodników' && <SeasonGoalsView ctx={ctx} />}

          {active === 'Forma zawodników' && (<Suspense fallback={null}><FormView ctx={ctx} /></Suspense>)}

          {active === 'Wyzwania' && <ChallengesView ctx={ctx} />}

          {active === 'Treningi' && (<Suspense fallback={null}><TrainingsView ctx={ctx} /></Suspense>)}

          {active === 'Mecze' && (<Suspense fallback={null}><MatchesView ctx={ctx} /></Suspense>)}

          {active === 'Zawodnicy' && !selectedAthlete && <PlayersListView ctx={ctx} />}

          {selectedAthlete && active === 'Zawodnicy' && (<Suspense fallback={null}><PlayerProfileView ctx={ctx} /></Suspense>)}

          {active === 'Testy sportowe' && (<Suspense fallback={null}><SportTestsView ctx={ctx} /></Suspense>)}

          {active === 'Ustawienia' && <SettingsView ctx={ctx} />}

          {active === 'Analityka' && analyticsSection === null && <AnalyticsOverviewView ctx={ctx} />}

          {active === 'Analityka' && analyticsSection !== null && <AnalyticsSectionView ctx={ctx} />}

          {seasonStatsEditorAthleteId !== null && (() => {
            const athlete = athletes.find(item => item.id === seasonStatsEditorAthleteId)
            if (!athlete) return null

            const editorMatches = matches
              .filter(
                match =>
                  (match.status ?? 'completed') === 'completed' &&
                  Boolean(seasonStatsDrafts[match.id])
              )
              .sort((a, b) => b.date.localeCompare(a.date))
            const isDefOrGk = athlete.position === 'Bramkarz' || athlete.position === 'Obrońca'

            return (
              <div
                className="player-modal-overlay"
                role="presentation"
                onClick={closeSeasonStatsEditor}
              >
                <section
                  className="player-modal-card"
                  role="dialog"
                  aria-modal="true"
                  aria-labelledby="season-stats-editor-title"
                  onClick={event => event.stopPropagation()}
                  style={{ maxWidth: 920 }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 }}>
                    <div>
                      <div style={{ color: '#f97316', fontSize: 10, fontWeight: 800, letterSpacing: 0.8 }}>
                        EDYCJA DANYCH MECZOWYCH
                      </div>
                      <h2 id="season-stats-editor-title" style={{ margin: '5px 0 0' }}>
                        {athlete.name} · {athlete.position}
                      </h2>
                    </div>
                    <button
                      type="button"
                      className="secondary"
                      aria-label="Zamknij edycję statystyk"
                      onClick={closeSeasonStatsEditor}
                      style={{ padding: '6px 10px' }}
                    >
                      ✕
                    </button>
                  </div>

                  <p className="muted" style={{ fontSize: 12, lineHeight: 1.5, margin: '10px 0 14px' }}>
                    Zmiany dotyczą poszczególnych meczów. Statystyki sezonu zostaną przeliczone, a dane meczu zaktualizowane.
                  </p>

                  {editorMatches.length === 0 ? (
                    <div className="empty-state">Brak rozegranych meczów do edycji.</div>
                  ) : (
                    <div style={{ display: 'grid', gap: 10 }}>
                      {editorMatches.map(match => {
                        const draft = seasonStatsDrafts[match.id]
                        const existingStat = match.playerStats.find(
                          stat => stat.athleteId === athlete.id
                        )
                        const fieldsEnabled = Boolean(existingStat) || draft.included

                        return (
                          <div key={match.id} className="slider-box">
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                              <div>
                                <strong>{match.date} · vs {match.opponent}</strong>
                                <div className="small-label" style={{ marginTop: 3 }}>
                                  {match.matchType === 'friendly' ? 'Sparing' : 'Liga'} · Wynik {match.result}
                                </div>
                              </div>
                              {existingStat ? (
                                <span className="small-label">Dane zawodnika zapisane</span>
                              ) : (
                                <label style={{ display: 'flex', alignItems: 'center', gap: 7, fontSize: 12 }}>
                                  <input
                                    type="checkbox"
                                    checked={draft.included}
                                    onChange={event =>
                                      updateSeasonStatsDraft(match.id, { included: event.target.checked })
                                    }
                                  />
                                  Dodaj zawodnika do meczu
                                </label>
                              )}
                            </div>

                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(110px, 1fr))', gap: 10, marginTop: 12 }}>
                              <label>
                                <span className="small-label">Minuty</span>
                                <input
                                  className="field"
                                  type="number"
                                  min="0"
                                  max="5000"
                                  step="1"
                                  disabled={!fieldsEnabled}
                                  value={draft.minutes}
                                  onChange={event =>
                                    updateSeasonStatsDraft(match.id, { minutes: event.target.value })
                                  }
                                />
                              </label>
                              <label>
                                <span className="small-label">Bramki</span>
                                <input
                                  className="field"
                                  type="number"
                                  min="0"
                                  step="1"
                                  disabled={!fieldsEnabled}
                                  value={draft.goals}
                                  onChange={event =>
                                    updateSeasonStatsDraft(match.id, { goals: event.target.value })
                                  }
                                />
                              </label>
                              <label>
                                <span className="small-label">Asysty</span>
                                <input
                                  className="field"
                                  type="number"
                                  min="0"
                                  step="1"
                                  disabled={!fieldsEnabled}
                                  value={draft.assists}
                                  onChange={event =>
                                    updateSeasonStatsDraft(match.id, { assists: event.target.value })
                                  }
                                />
                              </label>
                              {isDefOrGk && (
                                <label style={{ display: 'flex', alignItems: 'center', gap: 7, fontSize: 12, paddingTop: 20 }}>
                                  <input
                                    type="checkbox"
                                    disabled={!fieldsEnabled}
                                    checked={draft.cleanSheet}
                                    onChange={event =>
                                      updateSeasonStatsDraft(match.id, { cleanSheet: event.target.checked })
                                    }
                                  />
                                  Czyste konto
                                </label>
                              )}
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  )}

                  <div className="muted" style={{ fontSize: 11, marginTop: 12 }}>
                    Po zapisaniu zmiany zostaną automatycznie zsynchronizowane z Supabase.
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 14 }}>
                    <button type="button" className="secondary" onClick={closeSeasonStatsEditor}>
                      Anuluj
                    </button>
                    <button
                      type="button"
                      className="primary"
                      onClick={saveSeasonStatsEditor}
                      disabled={editorMatches.length === 0}
                    >
                      Zapisz statystyki
                    </button>
                  </div>
                </section>
              </div>
            )
          })()}

          {postMatchCommentTarget && (() => {
            const targetMatch = matches.find(match => match.id === postMatchCommentTarget.matchId)
            const targetPlayer = targetMatch
              ? getSortedMatchPlayers(targetMatch, athletes, true).find(
                  player => player.athlete.id === postMatchCommentTarget.athleteId
                )
              : undefined

            if (!targetMatch || !targetPlayer) return null

            const rating = getMatchPerformanceRating(targetPlayer.stat, targetPlayer.athlete)
            return (
              <div
                className="player-modal-overlay"
                role="presentation"
                onClick={() => setPostMatchCommentTarget(null)}
              >
                <section
                  className="player-modal-card"
                  role="dialog"
                  aria-modal="true"
                  aria-labelledby="post-match-comment-title"
                  onClick={event => event.stopPropagation()}
                  style={{ maxWidth: 560 }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 }}>
                    <div>
                      <div style={{ color: '#f97316', fontSize: 10, fontWeight: 800, letterSpacing: 0.8 }}>
                        KOMENTARZ POMECZOWY · VS {targetMatch.opponent}
                      </div>
                      <h2 id="post-match-comment-title" style={{ margin: '5px 0 0' }}>
                        {targetPlayer.athlete.name}
                      </h2>
                    </div>
                    <button
                      type="button"
                      className="secondary"
                      aria-label="Zamknij komentarz pomeczowy"
                      onClick={() => setPostMatchCommentTarget(null)}
                      style={{ padding: '6px 10px' }}
                    >
                      ✕
                    </button>
                  </div>

                  <div className="slider-box" style={{ marginTop: 14 }}>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, fontSize: 12 }}>
                      <span>Pozycja: <strong>{targetPlayer.athlete.position}</strong></span>
                      <span>⏱️ <strong>{targetPlayer.stat.minutes ?? 0}&apos;</strong></span>
                      <span>⚽ <strong>{targetPlayer.stat.goals ?? 0}</strong></span>
                      <span>👟 <strong>{targetPlayer.stat.assists ?? 0}</strong></span>
                      <span>Ocena: <strong style={{ color: rating >= 8 ? '#86efac' : rating >= 6 ? '#fcd34d' : '#fca5a5' }}>{rating.toFixed(1)}</strong></span>
                    </div>
                  </div>

                  <div className="coach-feedback-box" style={{ marginTop: 12 }}>
                    <div style={{ color: '#f97316', fontSize: 10, fontWeight: 800, marginBottom: 5 }}>
                      💬 ODPOWIEDŹ ZAWODNIKA PO MECZU
                    </div>
                    <div style={{ fontSize: 13, whiteSpace: 'pre-wrap' }}>
                      {targetPlayer.stat.playerNote?.trim() || (
                        <span className="muted">Zawodnik nie dodał odpowiedzi w ankiecie pomeczowej.</span>
                      )}
                    </div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 10, fontSize: 12 }}>
                      <span>🔥 Zaangażowanie: <strong>{formatMatchSelfRating(targetPlayer.stat.engagement)}</strong></span>
                      <span>⚽ Jakość gry: <strong>{formatMatchSelfRating(targetPlayer.stat.gameRating)}</strong></span>
                      <span>🔋 Zmęczenie: <strong>{formatMatchSelfRating(targetPlayer.stat.fatigue)}</strong></span>
                    </div>
                  </div>

                  <div className="coach-feedback-box" style={{ marginTop: 12 }}>
                    <div style={{ color: '#f97316', fontSize: 10, fontWeight: 800, marginBottom: 5 }}>
                      ✍️ KOMENTARZ TRENERA DLA ZAWODNIKA
                    </div>
                    <div style={{ fontSize: 13, whiteSpace: 'pre-wrap' }}>
                      {targetPlayer.stat.coachMatchPlayerNote || <span className="muted">Brak komentarza.</span>}
                    </div>
                  </div>

                  <label style={{ display: 'block', marginTop: 12 }}>
                    <span className="muted" style={{ fontSize: 12 }}>Twój komentarz pomeczowy dla zawodnika</span>
                    <textarea
                      className="field"
                      rows={4}
                      value={postMatchCommentDraft}
                      onChange={event => setPostMatchCommentDraft(event.target.value)}
                      placeholder="Dodaj krótką informację zwrotną po meczu..."
                    />
                  </label>

                  <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 12 }}>
                    <button
                      type="button"
                      className="secondary"
                      onClick={() => setPostMatchCommentTarget(null)}
                    >
                      Anuluj
                    </button>
                    <button type="button" className="primary" onClick={savePostMatchComment}>
                      Zapisz komentarz
                    </button>
                  </div>
                </section>
              </div>
            )
          })()}
          <footer style={{ padding: '22px 4px 12px', textAlign: 'center' }}>
            <button
              type="button"
              onClick={openStatsConsentInfo}
              style={{
                padding: 4,
                border: 0,
                background: 'transparent',
                color: '#a1a1aa',
                fontSize: 12,
                textDecoration: 'underline'
              }}
            >
              Zasady i zgoda na statystyki
            </button>
          </footer>
        </main>
      </div>
      {renderStatsConsentModal()}
      {renderToast()}
    </div>
  )
}
