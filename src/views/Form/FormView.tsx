import type { AppController } from '@/hooks/useAppController'
import { getFormStatusInfo, normalizeFormScore } from '@/utils/formScore'

export function FormView({ ctx }: { ctx: AppController }) {
  const { athletePositionFilter, athletes, calculateLiveWeeklyRating, deleteWeeklyRatingRecord, displayAthletesByPosition, effectiveWeekPlannedSessions, effectiveWinterMode, formSubTab, getAutoTrainingWeekStats, incrementAllAthletesAttendance, latePenaltyPerSession, liveGroupAverage, loadWeekIntoDraft, matches, openPlayerPortal, overallGroupAverage, positionFilteredOverallRatingRows, ratingModalAthleteId, resolvedPrevRoundMatch, saveWeeklyRatingRecord, setAllAthletesFullAttendance, setAthleteAttendedSessions, setFormSubTab, setPrevRoundMatchId, setRatingModalAthleteId, setWeekDraftAttended, setWeekDraftBeyondBonus, setWeekDraftCoachAdj, setWeekDraftEngagementScore, setWeekDraftFeedback, setWeekDraftGameScore, setWeekDraftLateCount, setWeekDraftWinsCount, setWeekEndInput, setWeekForceWinterMode, setWeekLabelInput, setWeekManualPlannedSessions, setWeekStartInput, showToast, weekCompletedMatchesCount, weekDraftBeyondBonus, weekDraftEngagementScore, weekDraftFeedback, weekEndInput, weekForceWinterMode, weekLabelInput, weekManualPlannedSessions, weekStartInput, weekTrainingSessionsCount, weeklyRatings } = ctx

  return (
    <>
      <div className="subtabs-bar">
        {([
          { key: 'week', label: 'Ocena tygodnia' },
          { key: 'ranking', label: 'Ranking' },
          { key: 'history', label: 'Historia' }
        ] as const).map(tab => (
          <button
            key={tab.key}
            type="button"
            className={`subtab-btn ${formSubTab === tab.key ? 'active' : ''}`}
            onClick={() => {
              setFormSubTab(tab.key)
              setRatingModalAthleteId(null)
            }}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {formSubTab === 'ranking' && (
        <>
      <section className="panel">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
          <div>
            <h2>📜 Mecz źródłowy dla „Formy z poprzedniej rundy”</h2>
            <p className="muted" style={{ fontSize: 13, margin: '4px 0 0' }}>
              System wylicza osobny wskaźnik <strong>Formy z poprzedniej rundy</strong> (skala 0–100 pkt, baza 50 pkt) bezpośrednio z zapisanego w bazie meczu zbiorczego.
            </p>
          </div>
          {matches.length > 0 && (
            <div style={{ minWidth: 280 }}>
              <select
                className="field"
                style={{ marginTop: 0 }}
                value={resolvedPrevRoundMatch ? String(resolvedPrevRoundMatch.id) : ''}
                onChange={e => {
                  setPrevRoundMatchId(e.target.value)
                  showToast('Ustawienie poprzedniej rundy zostało zapisane.')
                }}
              >
                {matches.map(m => (
                  <option key={m.id} value={m.id}>
                    {m.date} — vs {m.opponent} ({m.result})
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>
      </section>

      <section className="panel">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
          <div>
            <h2>🏆 Forma Ogólna, Ostatni Tydzień i Poprzednia Runda</h2>
            <p className="muted" style={{ fontSize: 13, margin: '4px 0 0' }}>
              Ty widzisz dokładne punkty (<strong>0–100 pkt</strong>), a zawodnik w swoim panelu widzi wyłącznie opisową etykietę (<strong>🔥 Znakomita</strong>, <strong>🟢 Dobra</strong>, <strong>🟡 Neutralna</strong>, <strong>🔴 Słabsza</strong>).
            </p>
          </div>
          {overallGroupAverage !== null && (
            <span className="metric-pill-green">
              Średnia ogólna grupy: {overallGroupAverage} pkt
            </span>
          )}
        </div>

        {positionFilteredOverallRatingRows.length === 0 ? (
          <div className="empty-state">
            Brak zapisanych ocen tygodniowych ani meczu z poprzedniej rundy.<br />
            Zapisz pierwszy tydzień poniżej, aby wygenerować Formę zawodników.
          </div>
        ) : (
          <div className="test-card" style={{ padding: '14px 18px', marginTop: 16 }}>
            <div className="table-scroll">
              <div className="overall-table-inner">
                <div className="overall-rank-header">
                  <div>MIEJSCE</div>
                  <div>ZAWODNIK</div>
                  <div className="num-col">FORMA OGÓLNA</div>
                  <div className="num-col">OSTATNI TYG.</div>
                  <div className="num-col">📜 POPRZ. RUNDA</div>
                  <div className="num-col">DO ŚR. GRUPY</div>
                  <div className="num-col">FREKWENCJA</div>
                  <div className="num-col">REKORD</div>
                </div>

                {positionFilteredOverallRatingRows.map(row => {
                  const statusInfo = getFormStatusInfo(row.overallRating)
                  const prevStatusInfo =
                    row.prevRoundScore !== null ? getFormStatusInfo(row.prevRoundScore) : null
                  const diffToGroup =
                    overallGroupAverage !== null
                      ? Math.round(row.overallRating - overallGroupAverage)
                      : 0

                  return (
                    <div className="overall-rank-row" key={row.athleteId}>
                      <div className="ranking-place">{row.place}.</div>
                      <div className="ranking-athlete">
                        <div style={{ color: '#ffffff' }}>{row.athleteName}</div>
                        <div className="small-label" style={{ fontSize: 11, marginTop: 2 }}>{row.position}</div>
                      </div>
                      <div className="num-col">
                        <span
                          style={{
                            display: 'inline-block',
                            padding: '4px 10px',
                            borderRadius: 8,
                            background: statusInfo.bg,
                            border: `1px solid ${statusInfo.border}`,
                            color: statusInfo.color,
                            fontWeight: 900,
                            fontSize: 14
                          }}
                        >
                          {row.overallRating} pkt
                        </span>
                        <div style={{ fontSize: 10, color: statusInfo.color, marginTop: 2 }}>
                          {statusInfo.emoji} {statusInfo.label}
                        </div>
                      </div>
                      <div className="num-col" style={{ fontWeight: 800, color: '#fcd34d' }}>
                        {row.lastWeekRating !== null ? `${row.lastWeekRating} pkt` : '—'}
                      </div>
                      <div className="num-col">
                        {row.prevRoundScore !== null && prevStatusInfo ? (
                          <div>
                            <strong style={{ color: prevStatusInfo.color }}>
                              {row.prevRoundScore} pkt
                            </strong>
                            <div style={{ fontSize: 10, color: prevStatusInfo.color }}>
                              {prevStatusInfo.emoji} {prevStatusInfo.label}
                            </div>
                          </div>
                        ) : (
                          <span className="muted">—</span>
                        )}
                      </div>
                      <div
                        className="num-col"
                        style={{
                          fontWeight: 700,
                          fontSize: 12,
                          color: diffToGroup >= 0 ? '#86efac' : '#fcd34d'
                        }}
                      >
                        {diffToGroup >= 0 ? `+${diffToGroup} pkt` : `${diffToGroup} pkt`}
                      </div>
                      <div className="num-col" style={{ fontSize: 12 }}>
                        <strong>{row.totalAttended}/{row.totalPlanned}</strong>{' '}
                        <span className="muted">({row.attendancePct}%)</span>
                      </div>
                      <div className="num-col ranking-value">{row.bestRating} pkt</div>
                    </div>
                  )
                })}
              </div>
            </div>
          </div>
        )}
      </section>
        </>
      )}

      {formSubTab === 'week' && (
      <section className="panel">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <h2 style={{ margin: 0 }}>⭐ Podsumowanie Tygodnia Treningowego (0–100 pkt)</h2>
            {effectiveWinterMode && (
              <span className="winter-pill">❄️ Tryb okresu bez meczów (wagi treningowe +)</span>
            )}
          </div>
          {weekTrainingSessionsCount > 0 && (
            <span className="auto-pill">
              ⚡ Wykryto automatycznie {weekTrainingSessionsCount} trening(i) w tym tygodniu
            </span>
          )}
        </div>

        <div className="test-grid">
          <label>
            <span className="muted">Początek tygodnia (Poniedziałek)</span>
            <input
              className="field"
              type="date"
              value={weekStartInput}
              onChange={e => {
                setWeekStartInput(e.target.value)
                setWeekManualPlannedSessions(null)
                setWeekForceWinterMode(null)
                setWeekDraftAttended({})
                setWeekDraftLateCount({})
                setWeekDraftWinsCount({})
                setWeekDraftEngagementScore({})
              }}
            />
          </label>
          <label>
            <span className="muted">Koniec tygodnia (Niedziela)</span>
            <input
              className="field"
              type="date"
              value={weekEndInput}
              onChange={e => {
                setWeekEndInput(e.target.value)
                setWeekManualPlannedSessions(null)
                setWeekForceWinterMode(null)
                setWeekDraftAttended({})
                setWeekDraftLateCount({})
                setWeekDraftWinsCount({})
                setWeekDraftEngagementScore({})
              }}
            />
          </label>
          <label>
            <span className="muted">
              Planowane treningi {weekTrainingSessionsCount > 0 && weekManualPlannedSessions === null ? '(auto z Treningów)' : '(domyślnie 1)'}
            </span>
            <input
              className="field"
              type="number"
              min="1"
              max="14"
              value={effectiveWeekPlannedSessions}
              onChange={e => {
                const val = Math.max(1, Math.min(14, Math.floor(Number(e.target.value) || 1)))
                setWeekManualPlannedSessions(val)
              }}
            />
          </label>
          <label>
            <span className="muted">Tryb punktacji tygodnia</span>
            <select
              className="field"
              value={
                weekForceWinterMode === null
                  ? 'auto'
                  : weekForceWinterMode
                    ? 'winter'
                    : 'season'
              }
              onChange={e => {
                if (e.target.value === 'auto') setWeekForceWinterMode(null)
                else if (e.target.value === 'winter') setWeekForceWinterMode(true)
                else setWeekForceWinterMode(false)
              }}
            >
              <option value="auto">
                Automatyczny ({weekCompletedMatchesCount === 0 ? '❄️ Bez meczu' : '⚽ Meczowy'})
              </option>
              <option value="winter">❄️ Okres zimowy / bez meczów (wyższa waga treningu)</option>
              <option value="season">⚽ Sezon meczowy (standardowe wagi)</option>
            </select>
          </label>
        </div>

        <label style={{ display: 'block', marginTop: 14 }}>
          <span className="muted">Nazwa mikrocyklu (opcjonalnie)</span>
          <input
            className="field"
            value={weekLabelInput}
            onChange={e => setWeekLabelInput(e.target.value)}
            placeholder="Np. Tydzień 12 – Okres przygotowawczy"
          />
        </label>

        {athletes.length > 0 && (
          <div style={{
            marginTop: 16,
            padding: '12px 14px',
            borderRadius: 10,
            background: '#0c0a09',
            border: '1px solid #2e2521',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 10
          }}>
            <span className="small-label" style={{ fontWeight: 700 }}>
              Szybka korekta obecności dla całej grupy:
            </span>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <button
                type="button"
                className="secondary"
                style={{ padding: '7px 12px', fontSize: 12 }}
                onClick={() => incrementAllAthletesAttendance(1)}
              >
                +1 trening dla wszystkich
              </button>
              <button
                type="button"
                className="secondary"
                style={{ padding: '7px 12px', fontSize: 12 }}
                onClick={() => incrementAllAthletesAttendance(-1)}
              >
                -1 trening dla wszystkich
              </button>
              <button
                type="button"
                className="secondary"
                style={{ padding: '7px 12px', fontSize: 12, color: '#86efac' }}
                onClick={setAllAthletesFullAttendance}
              >
                ✓ Wszyscy {effectiveWeekPlannedSessions}/{effectiveWeekPlannedSessions}
              </button>
            </div>
          </div>
        )}

        {athletes.length === 0 ? (
          <div className="empty-state">
            Dodaj najpierw zawodników w zakładce <strong>Zawodnicy</strong>.
          </div>
        ) : (
          <div style={{ marginTop: 20 }}>
            {displayAthletesByPosition.map(athlete => {
              const autoInfo = getAutoTrainingWeekStats(athlete.id, weekStartInput, weekEndInput)
              const calc = calculateLiveWeeklyRating(
                athlete,
                weekStartInput,
                weekEndInput
              )
              const shownScore = calc.displayRating ?? calc.finalRating
              const statusInfo = getFormStatusInfo(shownScore)
              const aboveAvg =
                liveGroupAverage !== null && shownScore >= liveGroupAverage
              const attRatioPct = Math.round(
                (calc.attendedSessions / Math.max(1, calc.plannedSessions)) * 100
              )

              return (
                <div key={athlete.id}>
                  <div className="test-card" style={{ padding: '8px 12px', marginBottom: 6 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', minWidth: 180 }}>
                        <strong style={{ color: '#ffffff' }}>{athlete.name}</strong>
                        <span className="small-label">{athlete.position}</span>
                        <span
                          style={{
                            padding: '3px 8px',
                            borderRadius: 7,
                            background: statusInfo.bg,
                            border: `1px solid ${statusInfo.border}`,
                            color: statusInfo.color,
                            fontWeight: 800,
                            fontSize: 12
                          }}
                        >
                          {shownScore} pkt
                        </span>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                        <span className="small-label">
                          Treningi {calc.attendedSessions}/{calc.plannedSessions}
                        </span>
                        <button
                          type="button"
                          className="stepper-btn"
                          aria-label={`Odejmij trening obecności: ${athlete.name}`}
                          onClick={() => setAthleteAttendedSessions(athlete.id, calc.attendedSessions - 1)}
                        >
                          −
                        </button>
                        <button
                          type="button"
                          className="stepper-btn"
                          aria-label={`Dodaj trening obecności: ${athlete.name}`}
                          onClick={() => setAthleteAttendedSessions(athlete.id, calc.attendedSessions + 1)}
                        >
                          +
                        </button>
                        <button
                          type="button"
                          className="secondary"
                          style={{ padding: '6px 10px', fontSize: 12 }}
                          onClick={() => setRatingModalAthleteId(athlete.id)}
                        >
                          Ocena
                        </button>
                      </div>
                    </div>
                  </div>
                  {ratingModalAthleteId === athlete.id && (
                    <div
                      className="player-modal-overlay"
                      onClick={() => setRatingModalAthleteId(null)}
                    >
                      <div
                        className="player-modal-card"
                        style={{ maxWidth: 1100 }}
                        onClick={e => e.stopPropagation()}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, marginBottom: 12 }}>
                          <h2 style={{ margin: 0 }}>Ocena tygodnia — {athlete.name}</h2>
                          <button
                            type="button"
                            className="secondary"
                            style={{ padding: '6px 10px', fontSize: 12 }}
                            onClick={() => setRatingModalAthleteId(null)}
                          >
                            Zamknij
                          </button>
                        </div>
                  <div className="test-card">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 14, flexWrap: 'wrap' }}>
                    <div style={{ flex: 1, minWidth: 260 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                        <strong style={{ fontSize: 16, color: '#ffffff' }}>{athlete.name}</strong>
                        <span className="small-label">({athlete.position} • PIN: <strong style={{ color: '#f97316' }}>{athlete.pin}</strong>)</span>
                        {autoInfo.hasAutoData && (
                          <span className="auto-pill">
                            ⚡ Auto z treningów: {autoInfo.autoAttended}/{autoInfo.autoPlanned}
                            {autoInfo.autoAvgCoachEngagement !== null ? ` • Zaang. ${autoInfo.autoAvgCoachEngagement}/10` : ''}
                          </span>
                        )}
                        {(calc.trainingWinsCount ?? 0) > 0 && (
                          <span className="crown-pill">
                            👑 Wygrana treningu: {calc.trainingWinsCount}× (+{calc.trainingWinsPts} pkt)
                          </span>
                        )}
                        {(calc.lateCount ?? 0) > 0 && (
                          <span className="late-pill">
                            ⏰ Spóźnienia: {calc.lateCount} ({calc.latePenaltyPts} pkt)
                          </span>
                        )}
                      </div>

                      <div style={{ marginTop: 8, fontSize: 11, color: '#a1a1aa', display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                        <span>Baza: <strong style={{ color: '#ffffff' }}>50</strong></span>
                        <span>Trening: <strong style={{ color: calc.breakdown.attendancePts >= 0 ? '#86efac' : '#fca5a5' }}>{calc.breakdown.attendancePts >= 0 ? `+${calc.breakdown.attendancePts}` : calc.breakdown.attendancePts}</strong></span>
                        {(calc.breakdown.winPts ?? 0) > 0 && (
                          <span>Wygrane 👑: <strong style={{ color: '#fde68a' }}>+{calc.breakdown.winPts}</strong></span>
                        )}
                        {calc.breakdown.matchPts > 0 && (
                          <span>Mecze: <strong style={{ color: '#fdba74' }}>+{calc.breakdown.matchPts}</strong></span>
                        )}
                        {calc.breakdown.challengePts > 0 && (
                          <span>Wyzwania: <strong style={{ color: '#fdba74' }}>+{calc.breakdown.challengePts}</strong></span>
                        )}
                        <span>Jakość/Zaang.: <strong style={{ color: calc.breakdown.surveyPts >= 0 ? '#86efac' : '#fca5a5' }}>{calc.breakdown.surveyPts >= 0 ? `+${calc.breakdown.surveyPts}` : calc.breakdown.surveyPts}</strong></span>
                      </div>

                      <div style={{ marginTop: 12, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
                        <div>
                          <div className="small-label">
                            Obecność na treningach w tym tygodniu:{' '}
                            <strong style={{ color: '#ffffff' }}>
                              {calc.attendedSessions} / {calc.plannedSessions} ({attRatioPct}%)
                            </strong>
                          </div>
                          <div className="att-stepper-bar">
                            <button
                              type="button"
                              className="stepper-btn"
                              onClick={() =>
                                setAthleteAttendedSessions(athlete.id, calc.attendedSessions - 1)
                              }
                            >
                              −
                            </button>

                            {Array.from({ length: calc.plannedSessions + 1 }, (_, i) => i).map(
                              stepVal => {
                                const isSelected = calc.attendedSessions === stepVal
                                let chipClass = 'att-pill-chip'
                                if (isSelected) {
                                  if (stepVal === calc.plannedSessions) chipClass += ' selected-full'
                                  else if (stepVal === 0) chipClass += ' selected-zero'
                                  else chipClass += ' selected-partial'
                                }
                                return (
                                  <button
                                    key={stepVal}
                                    type="button"
                                    className={chipClass}
                                    onClick={() => setAthleteAttendedSessions(athlete.id, stepVal)}
                                  >
                                    {stepVal}/{calc.plannedSessions}
                                  </button>
                                )
                              }
                            )}

                            <button
                              type="button"
                              className="stepper-btn"
                              onClick={() =>
                                setAthleteAttendedSessions(athlete.id, calc.attendedSessions + 1)
                              }
                            >
                              +
                            </button>
                          </div>
                        </div>

                        <div>
                          <div className="small-label">
                            👑 Wygrane treningi (+{effectiveWinterMode ? 5 : 4} pkt):
                          </div>
                          <div className="att-stepper-bar">
                            <button
                              type="button"
                              className="stepper-btn"
                              onClick={() =>
                                setWeekDraftWinsCount(prev => ({
                                  ...prev,
                                  [athlete.id]: Math.max(0, (calc.trainingWinsCount ?? 0) - 1)
                                }))
                              }
                            >
                              −
                            </button>
                            <strong style={{ minWidth: 28, textAlign: 'center', color: (calc.trainingWinsCount ?? 0) > 0 ? '#fde68a' : '#a1a1aa' }}>
                              {calc.trainingWinsCount ?? 0}
                            </strong>
                            <button
                              type="button"
                              className="stepper-btn"
                              onClick={() =>
                                setWeekDraftWinsCount(prev => ({
                                  ...prev,
                                  [athlete.id]: Math.min(calc.attendedSessions, (calc.trainingWinsCount ?? 0) + 1)
                                }))
                              }
                            >
                              +
                            </button>
                          </div>
                        </div>

                        <div>
                          <div className="small-label">
                            ⏰ Spóźnienia (-{latePenaltyPerSession} pkt):
                          </div>
                          <div className="att-stepper-bar">
                            <button
                              type="button"
                              className="stepper-btn"
                              onClick={() =>
                                setWeekDraftLateCount(prev => ({
                                  ...prev,
                                  [athlete.id]: Math.max(0, (calc.lateCount ?? 0) - 1)
                                }))
                              }
                            >
                              −
                            </button>
                            <strong style={{ minWidth: 28, textAlign: 'center', color: (calc.lateCount ?? 0) > 0 ? '#fcd34d' : '#a1a1aa' }}>
                              {calc.lateCount ?? 0}
                            </strong>
                            <button
                              type="button"
                              className="stepper-btn"
                              onClick={() =>
                                setWeekDraftLateCount(prev => ({
                                  ...prev,
                                  [athlete.id]: Math.min(calc.attendedSessions, (calc.lateCount ?? 0) + 1)
                                }))
                              }
                            >
                              +
                            </button>
                          </div>
                        </div>
                      </div>

                      <div className="test-grid" style={{ marginTop: 14 }}>
                        <div className="training-part-box" style={{ padding: 12 }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12 }}>
                            <span className="muted">⚽ Gra w tygodniu (1–10):</span>
                            <strong style={{ color: '#f97316' }}>{calc.gameScore}/10</strong>
                          </div>
                          <input
                            className="range-input"
                            type="range"
                            min="1"
                            max="10"
                            step="1"
                            value={calc.gameScore}
                            onChange={e =>
                              setWeekDraftGameScore(prev => ({
                                ...prev,
                                [athlete.id]: Number(e.target.value)
                              }))
                            }
                          />
                        </div>

                        <div className="training-part-box" style={{ padding: 12 }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12 }}>
                            <span className="muted">
                              🔥 Zaangażowanie tr. {autoInfo.autoAvgCoachEngagement !== null && weekDraftEngagementScore[athlete.id] === undefined ? '(auto)' : ''}:
                            </span>
                            <strong style={{ color: '#ffffff' }}>{calc.engagementScore}/10</strong>
                          </div>
                          <input
                            className="range-input"
                            type="range"
                            min="1"
                            max="10"
                            step="1"
                            value={calc.engagementScore}
                            onChange={e =>
                              setWeekDraftEngagementScore(prev => ({
                                ...prev,
                                [athlete.id]: Number(e.target.value)
                              }))
                            }
                          />
                        </div>

                        <div className="training-part-box" style={{ padding: 12 }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12 }}>
                            <span className="muted">✦ Bonus ekstra (0–15 pkt):</span>
                            <strong style={{ color: '#e879f9' }}>
                              +{weekDraftBeyondBonus[athlete.id] ?? 0} pkt
                            </strong>
                          </div>
                          <input
                            className="range-input"
                            type="range"
                            min="0"
                            max="15"
                            step="1"
                            value={weekDraftBeyondBonus[athlete.id] ?? 0}
                            onChange={e =>
                              setWeekDraftBeyondBonus(prev => ({
                                ...prev,
                                [athlete.id]: Number(e.target.value)
                              }))
                            }
                          />
                        </div>

                        <div className="training-part-box" style={{ padding: 12 }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12 }}>
                            <span className="muted">Korekta trenera (-15 do +15):</span>
                            <strong style={{ color: '#fdba74' }}>
                              {calc.coachAdjustment >= 0
                                ? `+${calc.coachAdjustment} pkt`
                                : `${calc.coachAdjustment} pkt`}
                            </strong>
                          </div>
                          <input
                            className="range-input"
                            type="range"
                            min="-15"
                            max="15"
                            step="1"
                            value={calc.coachAdjustment}
                            onChange={e =>
                              setWeekDraftCoachAdj(prev => ({
                                ...prev,
                                [athlete.id]: Number(e.target.value)
                              }))
                            }
                          />
                        </div>
                      </div>

                      <label style={{ display: 'block', marginTop: 12 }}>
                        <span style={{ fontSize: 12, color: '#fdba74', fontWeight: 700 }}>
                          💬 Komentarz za cały tydzień dla {athlete.name} (widoczny dla gracza):
                        </span>
                        <input
                          className="field"
                          style={{ marginTop: 6, padding: '10px 12px', fontSize: 13 }}
                          value={weekDraftFeedback[athlete.id] ?? ''}
                          onChange={e =>
                            setWeekDraftFeedback(prev => ({
                              ...prev,
                              [athlete.id]: e.target.value
                            }))
                          }
                          placeholder={`Podsumowanie tygodnia dla ${athlete.name}...`}
                        />
                      </label>
                    </div>

                    <div style={{ textAlign: 'right', minWidth: 145 }}>
                      <div
                        style={{
                          display: 'inline-block',
                          padding: '10px 16px',
                          borderRadius: 12,
                          background: statusInfo.bg,
                          border: `1px solid ${statusInfo.border}`,
                          color: statusInfo.color,
                          fontWeight: 900,
                          fontSize: 22
                        }}
                      >
                        {shownScore} pkt
                      </div>
                      <div style={{ fontSize: 11, fontWeight: 800, color: statusInfo.color, marginTop: 6 }}>
                        {statusInfo.upperLabel}
                      </div>
                      <div style={{ fontSize: 10, color: '#71717a', marginTop: 2 }}>
                        (Gracz widzi tylko opis)
                      </div>
                      {liveGroupAverage !== null && (
                        <div style={{ fontSize: 11, color: aboveAvg ? '#86efac' : '#a1a1aa', marginTop: 4 }}>
                          {aboveAvg ? '▲ Powyżej śr. grupy' : '▼ Poniżej śr. grupy'}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
                      </div>
                    </div>
                  )}
                </div>
              )
            })}

            <div style={{ marginTop: 22, display: 'flex', gap: 12, flexWrap: 'wrap' }}>
              <button className="primary" onClick={saveWeeklyRatingRecord}>
                ✓ Zapisz stan tygodnia i zaktualizuj Formę Ogólną
              </button>
              <button
                type="button"
                className="secondary"
                onClick={() => openPlayerPortal('rating')}
              >
                📱 Podgląd widoku zawodnika
              </button>
            </div>
          </div>
        )}
      </section>

      )}
      {formSubTab === 'history' && (
      <section className="panel">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
          <h2>📊 Historia Formy Tygodniowej</h2>
          <span className="muted">{weeklyRatings.length} zapisanych tygodni</span>
        </div>

        {weeklyRatings.length === 0 ? (
          <div className="empty-state">
            Nie zapisano jeszcze żadnego tygodnia.<br />
            Uzupełnij dane powyżej i kliknij <strong>Zapisz stan tygodnia</strong>.
          </div>
        ) : weeklyRatings.map(record => {
          const sortedEntries = [...record.entries].sort(
            (a, b) =>
              normalizeFormScore(b.displayRating ?? b.finalRating) -
              normalizeFormScore(a.displayRating ?? a.finalRating)
          )
          const visibleEntries =
            athletePositionFilter === 'Wszyscy'
              ? sortedEntries
              : sortedEntries.filter(entry =>
                  athletes.find(athlete => athlete.id === entry.athleteId)?.position ===
                  athletePositionFilter
                )
          const normGroupAvg = normalizeFormScore(record.groupAverage)

          return (
            <details className="test-card" key={record.id}>
              <summary style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, cursor: 'pointer' }}>
                <div>
                  <span className="small-label">
                    {record.weekStart} – {record.weekEnd} • Planowane treningi: <strong>{record.plannedSessions}</strong>
                  </span>
                  <strong style={{ display: 'block', marginTop: 4, color: '#ffffff' }}>{record.label}</strong>
                  <span style={{ display: 'block', fontSize: 13, color: '#f97316', fontWeight: 700, marginTop: 3 }}>
                    ⭐ Średnia grupy: {normGroupAvg} pkt
                  </span>
                </div>
                <span className="small-label">Rozwiń historię</span>
              </summary>

              <div style={{ marginTop: 14 }}>
                <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', marginBottom: 12 }}>
                  <button
                    className="secondary"
                    style={{ padding: '7px 12px', fontSize: 12 }}
                    onClick={() => loadWeekIntoDraft(record)}
                  >
                    Aktualizuj tydzień
                  </button>
                  <button
                    className="danger"
                    style={{ padding: '7px 12px', fontSize: 12 }}
                    onClick={() => deleteWeeklyRatingRecord(record.id)}
                  >
                    Usuń
                  </button>
                </div>

              <div className="table-scroll">
                <div className="ranking-table-inner">
                  <div className="ranking-header">
                    <div>MIEJSCE</div>
                    <div>ZAWODNIK (TRENINGI)</div>
                    <div>FORMA TYG.</div>
                    <div>DO ŚR. GRUPY</div>
                  </div>

                  {visibleEntries.length === 0 ? (
                    <div className="empty-state">
                      Brak zawodników na wybranej pozycji w tym tygodniu.
                    </div>
                  ) : visibleEntries.map((en, idx) => {
                    const ath = athletes.find(a => a.id === en.athleteId)
                    const shownScore = normalizeFormScore(en.displayRating ?? en.finalRating)
                    const diff = shownScore - normGroupAvg
                    const statusInfo = getFormStatusInfo(shownScore)

                    return (
                      <div className="ranking-row" key={en.athleteId}>
                        <div className="ranking-place">{idx + 1}.</div>
                        <div className="ranking-athlete">
                          {ath?.name ?? 'Zawodnik'}{' '}
                          <span className="small-label" style={{ fontWeight: 400 }}>
                            ({en.attendedSessions}/{en.plannedSessions} tr. • Gra {en.gameScore ?? '—'}/10 • Zaang. {en.engagementScore ?? '—'}/10)
                          </span>
                          {(en.trainingWinsCount ?? 0) > 0 && (
                            <span className="crown-pill" style={{ marginLeft: 6 }}>
                              👑 {en.trainingWinsCount}× wygrana
                            </span>
                          )}
                          {(en.lateCount ?? 0) > 0 && (
                            <span className="late-pill" style={{ marginLeft: 6 }}>
                              ⏰ {en.lateCount} spóźn. ({en.latePenaltyPts} pkt)
                            </span>
                          )}
                          {en.privateFeedback && (
                            <div className="small-label" style={{ color: '#fdba74', marginTop: 2 }}>
                              💬 Komentarz tyg.: „{en.privateFeedback}”
                            </div>
                          )}
                        </div>
                        <div>
                          <span
                            style={{
                              padding: '3px 9px',
                              borderRadius: 6,
                              background: statusInfo.bg,
                              border: `1px solid ${statusInfo.border}`,
                              color: statusInfo.color,
                              fontWeight: 800
                            }}
                          >
                            {shownScore} pkt ({statusInfo.label})
                          </span>
                        </div>
                        <div style={{ fontWeight: 700, fontSize: 12, color: diff >= 0 ? '#86efac' : '#fcd34d' }}>
                          {diff >= 0 ? `+${diff} pkt` : `${diff} pkt`}
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
            </div>
            </details>
          )
        })}
      </section>
      )}
    </>
  )
}
