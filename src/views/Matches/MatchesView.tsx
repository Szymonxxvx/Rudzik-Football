import type { AppController } from '@/hooks/useAppController'
import { MatchMvpBadge } from '@/components/shared/MatchMvpBadge'
import { MatchStatsLine } from '@/components/shared/MatchStatsLine'
import { SetPiecesBoard } from '@/views/Matches/SetPiecesBoard'
import { FORMATIONS } from '@/constants/formations'
import { positions } from '@/constants/positions'
import type { Athlete } from '@/types/athlete'
import type { MatchPlayerStat, MatchScoreboardEntry } from '@/types/match'
import type { GoalBodyPart } from '@/types/test'
import { getAthleteShirtNumber, getPlayerInitials, getShortPlayerName, sortAthletesByPosition } from '@/utils/athletes'
import { formatMatchSelfRating, getMatchLineup, getMatchMvpLeaders, getMatchMvpVoteCounts, getMatchPerformanceRating, getSortedMatchPlayers } from '@/utils/matchStats'
import { getPitchSlotCandidates } from '@/utils/setPieces'

export function MatchesView({ ctx }: { ctx: AppController }) {
  const { activeAthletes, activePitchSlotId, addDraftTacticalInstruction, assignPlayerToBench, assignPlayerToPitchSlot, athletes, copySurveyLink, deleteMatch, displayAthletesByPosition, editingMatchId, editingMatchNoteId, editingMatchNoteText, generateMatchPeriodSummary, getMatchAverages, handleFormationChange, matchCoachNote, matchDate, matchDescription, matchDraftStats, matchFormation, matchHideLineup, matchLocation, matchMeetingTime, matchModalAthleteId, matchOpponent, matchResult, matchStatus, matchTime, matchType, matchTypeFilter, matches, matchesSubTab, newTacticalInputByPlayer, removeDraftTacticalInstruction, removePlayerFromSquad, resetMatchForm, saveEditedCoachMatchNote, saveMatch, saveMatchPeriodSummary, setActivePitchSlotId, setDraftTacticalStatus, setEditingMatchNoteId, setEditingMatchNoteText, setMatchCoachNote, setMatchDate, setMatchDescription, setMatchHideLineup, setMatchLocation, setMatchMeetingTime, setMatchModalAthleteId, setMatchOpponent, setMatchResult, setMatchStatus, setMatchTime, setMatchType, setMatchTypeFilter, setMatchesSubTab, setNewTacticalInputByPlayer, setPostMatchCommentDraft, setPostMatchCommentTarget, setSummaryDraft, setSummaryEndDate, setSummaryError, setSummaryFormation, setSummaryResultInput, setSummaryStartDate, startEditMatch, startNewMatchBuilder, summaryDraft, summaryEndDate, summaryError, summaryFormation, summaryResultInput, summaryStartDate, toggleCleanSheetForDefendersAndGk, updateDraftStat, updateMatchTactics } = ctx

  const currentSlots = FORMATIONS[matchFormation] ?? FORMATIONS['1-4-3-3']
  const startersMapBySlot: Record<string, Athlete> = {}
  athletes.forEach(a => {
    const st = matchDraftStats[a.id]
    if (st?.played && st.role === 'starter' && st.pitchSlotId) {
      startersMapBySlot[st.pitchSlotId] = a
    }
  })

  const benchAthletes = sortAthletesByPosition(athletes.filter(
    a => matchDraftStats[a.id]?.played && matchDraftStats[a.id]?.role === 'bench'
  ))
  const availableAthletes = sortAthletesByPosition(displayAthletesByPosition.filter(
    a => !matchDraftStats[a.id]?.played
  ))

  const modalAthlete =
    matchModalAthleteId !== null
      ? athletes.find(a => a.id === matchModalAthleteId) ?? null
      : null
  const modalDraft = modalAthlete ? matchDraftStats[modalAthlete.id] : undefined

  return (
    <>
      {/* OKIENKO MODALNE PO KLIKNIĘCIU W ZAWODNIKA NA BOISKU LUB ŁAWCE (BEZ ZJEŻDŻANIA W DÓŁ) */}
      {modalAthlete && modalDraft && modalDraft.played && (
        <div className="player-modal-overlay" onClick={() => setMatchModalAthleteId(null)}>
          <div className="player-modal-card" onClick={e => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, marginBottom: 14 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <div className="pitch-circle" style={{ width: 44, height: 44 }}>
                  {getPlayerInitials(modalAthlete.name)}
                </div>
                <div>
                  <div style={{ fontSize: 10, fontWeight: 800, color: '#f97316', letterSpacing: 1 }}>
                    ZADANIA I ROLA MECZOWA
                  </div>
                  <h3 style={{ margin: '2px 0', fontSize: 18 }}>
                    {modalAthlete.name}{' '}
                    <span className="small-label" style={{ fontWeight: 400 }}>
                      ({modalDraft.role === 'starter'
                        ? `Wyjściowa 11 • ${modalDraft.pitchRoleLabel ?? ''}`
                        : 'Ławka rezerwowych'})
                    </span>
                  </h3>
                </div>
              </div>

              <button
                type="button"
                className="secondary"
                style={{ padding: '6px 10px', fontSize: 12 }}
                onClick={() => setMatchModalAthleteId(null)}
              >
                ✕ Zamknij
              </button>
            </div>

            {/* Przełącznik widoczności dla zawodnika */}
            <div style={{
              padding: '10px 12px',
              borderRadius: 10,
              background: '#0c0a09',
              border: '1px solid #2e2521',
              marginBottom: 14,
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: 8
            }}>
              <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: 12, color: modalDraft.showTacticalToPlayer ? '#86efac' : '#a1a1aa' }}>
                <input
                  type="checkbox"
                  checked={modalDraft.showTacticalToPlayer}
                  onChange={e => updateDraftStat(modalAthlete.id, 'showTacticalToPlayer', e.target.checked)}
                  style={{ width: 17, height: 17, accentColor: '#22c55e' }}
                />
                <strong>
                  {modalDraft.showTacticalToPlayer ? '👁️ Widoczne dla zawodnika w jego panelu' : '🙈 Ukryte (widzi tylko Trener)'}
                </strong>
              </label>
            </div>

            {/* Polecenia taktyczne przypisane do klikniętego zawodnika */}
            <div style={{ padding: 14, borderRadius: 12, background: '#0c0a09', border: '1px solid #2e2521' }}>
              <div style={{ fontSize: 12, fontWeight: 800, color: '#fdba74', marginBottom: 8 }}>
                🎯 Zadania taktyczne na ten mecz:
              </div>

              {modalDraft.tacticalInstructions.length === 0 ? (
                <div className="muted" style={{ fontSize: 12, marginBottom: 8 }}>
                  Brak przypisanych zadań. Wpisz pierwsze polecenie taktyczne poniżej:
                </div>
              ) : (
                modalDraft.tacticalInstructions.map(ins => (
                  <div className="tactical-row" key={ins.id}>
                    <span style={{ color: '#f4f4f5', flex: 1 }}>{ins.text}</span>
                    <div style={{ display: 'flex', gap: 5, alignItems: 'center' }}>
                      <button
                        type="button"
                        className={`tac-btn ${ins.status === 'done' ? 'done-active' : ''}`}
                        onClick={() =>
                          setDraftTacticalStatus(
                            modalAthlete.id,
                            ins.id,
                            ins.status === 'done' ? 'pending' : 'done'
                          )
                        }
                      >
                        ➕ Zrobione
                      </button>
                      <button
                        type="button"
                        className={`tac-btn ${ins.status === 'failed' ? 'failed-active' : ''}`}
                        onClick={() =>
                          setDraftTacticalStatus(
                            modalAthlete.id,
                            ins.id,
                            ins.status === 'failed' ? 'pending' : 'failed'
                          )
                        }
                      >
                        ➖ Nie zrobione
                      </button>
                      <button
                        type="button"
                        style={{ background: 'transparent', border: 0, color: '#71717a', fontSize: 14 }}
                        onClick={() => removeDraftTacticalInstruction(modalAthlete.id, ins.id)}
                      >
                        ✕
                      </button>
                    </div>
                  </div>
                ))
              )}

              <div style={{ display: 'flex', gap: 8, marginTop: 10 }}>
                <input
                  className="field"
                  autoFocus
                  style={{ marginTop: 0, padding: '9px 11px', fontSize: 12 }}
                  value={newTacticalInputByPlayer[modalAthlete.id] ?? ''}
                  onChange={e =>
                    setNewTacticalInputByPlayer(prev => ({
                      ...prev,
                      [modalAthlete.id]: e.target.value
                    }))
                  }
                  onKeyDown={e => {
                    if (e.key === 'Enter') {
                      e.preventDefault()
                      addDraftTacticalInstruction(modalAthlete.id)
                    }
                  }}
                  placeholder={`Wpisz zadanie dla ${getShortPlayerName(modalAthlete.name)}...`}
                />
                <button
                  type="button"
                  className="primary"
                  style={{ padding: '9px 14px', fontSize: 12, whiteSpace: 'nowrap' }}
                  onClick={() => addDraftTacticalInstruction(modalAthlete.id)}
                >
                  + Dodaj
                </button>
              </div>
            </div>

            {/* Statystyki po meczu (tylko gdy mecz jest Rozegrany) */}
            {matchStatus === 'completed' && (
              <div style={{ marginTop: 14, padding: 14, borderRadius: 12, background: '#0c0a09', border: '1px solid #2e2521' }}>
                <div style={{ fontSize: 12, fontWeight: 800, color: '#fdba74', marginBottom: 8 }}>
                  📊 Liczby i ocena po meczu:
                </div>
                <div className="test-grid" style={{ gridTemplateColumns: 'repeat(3, 1fr)', gap: 10 }}>
                  <label>
                    <span className="small-label">Minuty</span>
                    <input
                      className="field"
                      type="number"
                      min="0"
                      max="130"
                      value={modalDraft.minutes}
                      onChange={e => updateDraftStat(modalAthlete.id, 'minutes', e.target.value)}
                    />
                  </label>
                  <label>
                    <span className="small-label">Bramki</span>
                    <input
                      className="field"
                      type="number"
                      min="0"
                      value={modalDraft.goals}
                      onChange={e => updateDraftStat(modalAthlete.id, 'goals', e.target.value)}
                    />
                  </label>
                  <label>
                    <span className="small-label">Asysty</span>
                    <input
                      className="field"
                      type="number"
                      min="0"
                      value={modalDraft.assists}
                      onChange={e => updateDraftStat(modalAthlete.id, 'assists', e.target.value)}
                    />
                  </label>
                </div>
                {Number(modalDraft.goals) > 0 && (
                  <div style={{ marginTop: 10 }}>
                    <div className="small-label" style={{ marginBottom: 6 }}>
                      Opcjonalne oznaczenie części ciała dla każdego gola
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(145px, 1fr))', gap: 8 }}>
                      {Array.from({
                        length: Math.max(0, Math.floor(Number(modalDraft.goals) || 0))
                      }).map((_, index) => (
                        <label key={index}>
                          <span className="small-label">Gol #{index + 1}</span>
                          <select
                            className="field"
                            value={modalDraft.goalBodyParts[index] ?? ''}
                            onChange={event => {
                              const next = [...modalDraft.goalBodyParts]
                              const value = event.target.value
                              next[index] =
                                value === 'head' || value === 'leftLeg' || value === 'rightLeg'
                                  ? value
                                  : null
                              updateDraftStat(modalAthlete.id, 'goalBodyParts', next)
                            }}
                          >
                            <option value="">Nieoznaczony</option>
                            <option value="rightLeg">Prawa noga</option>
                            <option value="leftLeg">Lewa noga</option>
                            <option value="head">Głowa</option>
                          </select>
                        </label>
                      ))}
                    </div>
                    <div className="muted" style={{ fontSize: 10, marginTop: 5 }}>
                      Dawne gole oraz gole bez oznaczenia nie są doliczane do sylwetki.
                    </div>
                  </div>
                )}

                {(modalAthlete.position === 'Bramkarz' || modalAthlete.position === 'Obrońca') && (
                  <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, marginTop: 10, cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={modalDraft.cleanSheet}
                      onChange={e => updateDraftStat(modalAthlete.id, 'cleanSheet', e.target.checked)}
                      style={{ width: 17, height: 17, accentColor: '#f97316' }}
                    />
                    <span style={{ fontSize: 13 }}>🧤 Czyste konto</span>
                  </label>
                )}

                <label style={{ display: 'block', marginTop: 10 }}>
                  <span className="small-label">Komentarz pomeczowy dla zawodnika</span>
                  <input
                    className="field"
                    value={modalDraft.coachPlayerNote}
                    onChange={e => updateDraftStat(modalAthlete.id, 'coachPlayerNote', e.target.value)}
                    placeholder="Krótki feedback po występie..."
                  />
                </label>
              </div>
            )}

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, marginTop: 18, flexWrap: 'wrap' }}>
              <div style={{ display: 'flex', gap: 8 }}>
                {modalDraft.role === 'starter' && (
                  <button
                    type="button"
                    className="secondary"
                    style={{ padding: '8px 12px', fontSize: 12 }}
                    onClick={() => assignPlayerToBench(modalAthlete.id, false)}
                  >
                    🪑 Przenieś na ławkę
                  </button>
                )}
                <button
                  type="button"
                  className="danger"
                  style={{ padding: '8px 12px', fontSize: 12 }}
                  onClick={() => removePlayerFromSquad(modalAthlete.id)}
                >
                  Usuń ze składu
                </button>
              </div>

              <button
                type="button"
                className="primary"
                style={{ padding: '10px 18px', fontSize: 13 }}
                onClick={() => setMatchModalAthleteId(null)}
              >
                ✓ Zapisz i zamknij
              </button>
            </div>
          </div>
        </div>
      )}

      {/* GÓRNE ZAKŁADKI MODUŁU MECZE (ZERO CHAOSU) */}
      <div className="subtabs-bar">
        <button
          type="button"
          className={`subtab-btn ${matchesSubTab === 'list' ? 'active' : ''}`}
          onClick={() => setMatchesSubTab('list')}
        >
          📅 Lista meczów ({matches.length})
        </button>
        <button
          type="button"
          className={`subtab-btn ${matchesSubTab === 'builder' ? 'active' : ''}`}
          onClick={() => setMatchesSubTab('builder')}
        >
          {editingMatchId !== null
            ? `✏️ Edytujesz: vs ${matchOpponent || 'Mecz'}`
            : '⚽ Kreator składu (Boisko + Ławka)'}
        </button>
        <button
          type="button"
          className={`subtab-btn ${matchesSubTab === 'summary' ? 'active' : ''}`}
          onClick={() => setMatchesSubTab('summary')}
        >
          📊 Generator podsumowania
        </button>
        <button
          type="button"
          className="primary"
          style={{ marginLeft: 'auto', padding: '10px 16px', fontSize: 13 }}
          onClick={startNewMatchBuilder}
        >
          + Nowy mecz / skład
        </button>
      </div>

      {/* ZAKŁADKA 1: CZYSTA LISTA MECZÓW */}
      {matchesSubTab === 'list' && (
        <section className="panel">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginBottom: 12 }}>
            <div>
              <h2 style={{ marginBottom: 4 }}>📅 Zaplanowane i Rozegrane Mecze</h2>
              <p className="muted" style={{ fontSize: 13, margin: 0 }}>
                Kliknij <strong>⚽ Skład i zadania</strong>, aby otworzyć boisko taktyczne, ławkę rezerwowych i przypisać zadania zawodnikom.
              </p>
            </div>
          </div>

          {matches.length === 0 ? (
            <div className="empty-state">
              Nie dodano jeszcze żadnego meczu.<br />
              Kliknij <strong>+ Nowy mecz / skład</strong> powyżej, aby ustawić pierwszą 11 i ławkę rezerwowych.
            </div>
          ) : (
            <>
              <label style={{ display: 'block', maxWidth: 260, marginBottom: 14 }}>
                <span className="muted" style={{ fontSize: 12 }}>Pokaż mecze</span>
                <select
                  className="field"
                  value={matchTypeFilter}
                  onChange={e => setMatchTypeFilter(e.target.value as 'all' | 'league' | 'friendly')}
                >
                  <option value="all">Wszystkie mecze</option>
                  <option value="league">Mecze ligowe</option>
                  <option value="friendly">Sparingi</option>
                </select>
              </label>
              {matches.filter(match => matchTypeFilter === 'all' || match.matchType === matchTypeFilter).length === 0 ? (
                <div className="empty-state">Brak meczów w wybranej kategorii.</div>
              ) : matches
            .filter(match => matchTypeFilter === 'all' || match.matchType === matchTypeFilter)
            .map(match => {
            const isPlannedMatch = (match.status ?? 'completed') === 'planned'
            const { avgEngagement, avgFatigue, responsesCount } = getMatchAverages(match)
            const playerNotesCount = match.playerStats.filter(stat => stat.playerNote?.trim()).length
            const matchPlayers = getSortedMatchPlayers(match, athletes, true)
            const { slots: summarySlots, startersBySlot, bench: substitutePlayers } =
              getMatchLineup(match, athletes, true)
            const startingPlayers = summarySlots
              .map(slot => startersBySlot[slot.id])
              .filter((player): player is MatchScoreboardEntry => Boolean(player))
            const mvpVoteCounts = getMatchMvpVoteCounts(match)
            const mvpLeaders = getMatchMvpLeaders(matchPlayers, mvpVoteCounts)
            const mvpVoteDetails = (match.mvpVotes ?? [])
              .flatMap(vote => {
                const voter = athletes.find(athlete => athlete.id === vote.voterAthleteId) ?? {
                  id: vote.voterAthleteId,
                  name: `Zawodnik ${vote.voterAthleteId}`,
                  position: '—'
                }
                const candidate = athletes.find(
                  athlete => athlete.id === vote.candidateAthleteId
                ) ?? {
                  id: vote.candidateAthleteId,
                  name: `Zawodnik ${vote.candidateAthleteId}`,
                  position: '—'
                }
                return [{ ...vote, voter, candidate }]
              })
              .sort((a, b) => a.voter.name.localeCompare(b.voter.name, 'pl'))
            const startersCount = startingPlayers.length
            const benchCount = substitutePlayers.length
            const totalTasksCount = match.playerStats.reduce(
              (sum, ps) => sum + (ps.tacticalInstructions?.length ?? 0),
              0
            )
            const renderScoreboardRows = (players: MatchScoreboardEntry[]) => (
              <div className="match-scoreboard">
                <div>
                  <div
                    className="match-scoreboard-header"
                    style={{
                      display: 'grid',
                      gap: 8,
                      padding: '7px 10px',
                      color: '#a1a1aa',
                      fontSize: 10,
                      fontWeight: 800,
                      letterSpacing: 0.4
                    }}
                  >
                    <span>ZAWODNIK</span><span>MIN</span><span>⚽</span><span>👟</span><span>🧤</span><span>OCENA</span><span>MVP</span>
                  </div>
                  {players.length === 0 ? (
                    <div className="muted" style={{ padding: 10, fontSize: 12 }}>Brak zawodników w tej części składu.</div>
                  ) : players.map(({ athlete, stat }) => {
                    const rating = getMatchPerformanceRating(stat, athlete)
                    const ratingColor = rating >= 8
                      ? { color: '#86efac', background: '#13362b', border: '#21634b' }
                      : rating >= 6
                        ? { color: '#fcd34d', background: '#3d2e14', border: '#75561e' }
                        : { color: '#fca5a5', background: '#3f1717', border: '#7f1d1d' }
                    const isDefenderOrGoalkeeper =
                      athlete.position === 'Bramkarz' || athlete.position === 'Obrońca'

                    return (
                      <button
                        type="button"
                        className="match-scoreboard-row"
                        key={athlete.id}
                        onClick={() => {
                          setPostMatchCommentTarget({ matchId: match.id, athleteId: athlete.id })
                          setPostMatchCommentDraft(stat.coachMatchPlayerNote ?? '')
                        }}
                        aria-label={`Otwórz komentarz pomeczowy: ${athlete.name}`}
                        style={{
                          display: 'grid',
                          alignItems: 'center',
                          gap: 8,
                          width: '100%',
                          padding: '9px 10px',
                          border: 0,
                          borderTop: '1px solid #27272a',
                          background: 'transparent',
                          color: '#f4f4f5',
                          textAlign: 'left',
                          cursor: 'pointer'
                        }}
                      >
                        <span>
                          <span style={{ display: 'block', color: '#a1a1aa', fontSize: 10 }}>{athlete.position}</span>
                          <strong style={{ display: 'block', marginTop: 2, fontSize: 12 }}>
                            {athlete.name} <span className="muted">#{getAthleteShirtNumber(athlete)}</span>
                          </strong>
                          {stat.playerNote?.trim() && (
                            <span style={{ display: 'block', marginTop: 3, color: '#fdba74', fontSize: 10, fontWeight: 700 }}>
                              💬 Odpowiedź zawodnika
                            </span>
                          )}
                          <span style={{ display: 'block', marginTop: 3, color: '#d4d4d8', fontSize: 10 }}>
                            Samoocena: 🔥 {formatMatchSelfRating(stat.engagement)} ·
                            {' '}⚽ {formatMatchSelfRating(stat.gameRating)} ·
                            {' '}🔋 {formatMatchSelfRating(stat.fatigue)}
                          </span>
                        </span>
                        <span style={{ fontSize: 12 }}>{stat.minutes ?? 0}&apos;</span>
                        <span style={{ fontSize: 12 }}>⚽ {stat.goals ?? 0}</span>
                        <span style={{ fontSize: 12 }}>👟 {stat.assists ?? 0}</span>
                        <span style={{ fontSize: 12 }}>
                          {isDefenderOrGoalkeeper && stat.cleanSheet ? '🧤' : '—'}
                        </span>
                        <span
                          style={{
                            display: 'inline-flex',
                            justifyContent: 'center',
                            padding: '4px 7px',
                            border: `1px solid ${ratingColor.border}`,
                            borderRadius: 7,
                            color: ratingColor.color,
                            background: ratingColor.background,
                            fontSize: 12,
                            fontWeight: 900
                          }}
                        >
                          {rating.toFixed(1)}
                        </span>
                        <span style={{ fontSize: 11, color: '#fdba74', fontWeight: 800 }}>
                          🏆 {mvpVoteCounts[athlete.id] ?? 0}
                        </span>
                      </button>
                    )
                  })}
                </div>
              </div>
            )

            return (
              <div className="test-card" key={match.id}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 14, flexWrap: 'wrap' }}>
                  <div style={{ flex: 1, minWidth: 250 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                      <span className="small-label">
                        {match.date}{match.time ? ` • ${match.time}` : ''}
                      </span>
                      {isPlannedMatch ? (
                        <span className="status-planned-pill">⏳ ZAPLANOWANY</span>
                      ) : (
                        <span className="auto-pill">✓ ROZEGRANY</span>
                      )}
                      <span className="badge" style={{ marginTop: 0 }}>
                        {match.matchType === 'friendly' ? '🤝 Sparing' : match.matchType === 'league' ? '🏆 Liga' : 'Mecz bez kategorii'}
                      </span>
                      {match.formation && (
                        <span className="badge" style={{ marginTop: 0 }}>Formacja: {match.formation}</span>
                      )}
                      {totalTasksCount > 0 && (
                        <span className="badge" style={{ marginTop: 0 }}>🎯 Zadania taktyczne: {totalTasksCount}</span>
                      )}
                    </div>

                    <h3 style={{ margin: '8px 0 6px', fontSize: 19 }}>
                      vs {match.opponent}{' '}
                      {!isPlannedMatch && (
                        <span style={{ color: '#f97316', marginLeft: 8 }}>({match.result})</span>
                      )}
                    </h3>

                    {match.description && <p style={{ whiteSpace: 'pre-wrap' }}>{match.description}</p>}

                    {(match.meetingTime || match.location) && (
                      <div className="muted" style={{ fontSize: 12, marginBottom: 6 }}>
                        {match.meetingTime && <>🕒 Zbiórka: {match.meetingTime} </>}
                        {match.location && <>• 📍 {match.location}</>}
                      </div>
                    )}

                    <div className="muted" style={{ fontSize: 13 }}>
                      Wyjściowa 11: <strong style={{ color: '#ffffff' }}>{startersCount}</strong> • Ławka: <strong style={{ color: '#ffffff' }}>{benchCount}</strong>
                      {!isPlannedMatch && (
                        <>
                          {' • '}Ankiety graczy: <strong>{responsesCount}/{match.playerStats.length}</strong>
                          {' • '}💬 Odpowiedzi tekstowe: <strong>{playerNotesCount}</strong>
                        </>
                      )}
                    </div>

                    {!isPlannedMatch && (avgEngagement !== null || avgFatigue !== null) && (
                      <div style={{ marginTop: 4 }}>
                        {avgEngagement !== null && (
                          <span className="metric-pill-green">
                            🔥 Śr. zaangażowanie: {avgEngagement.toFixed(1)}/10
                          </span>
                        )}
                        {avgFatigue !== null && (
                          <span className="metric-pill-amber">
                            🔋 Śr. zmęczenie: {avgFatigue.toFixed(1)}/10
                          </span>
                        )}
                      </div>
                    )}

                    {editingMatchNoteId === match.id ? (
                      <div style={{ marginTop: 12 }}>
                        <textarea
                          className="field"
                          rows={2}
                          value={editingMatchNoteText}
                          onChange={e => setEditingMatchNoteText(e.target.value)}
                          placeholder="Wpisz prywatną analizę meczu..."
                        />
                        <div style={{ marginTop: 8, display: 'flex', gap: 8 }}>
                          <button className="primary" style={{ padding: '7px 12px', fontSize: 12 }} onClick={() => saveEditedCoachMatchNote(match.id)}>
                            Zapisz notatkę
                          </button>
                          <button className="secondary" style={{ padding: '7px 12px', fontSize: 12 }} onClick={() => setEditingMatchNoteId(null)}>
                            Anuluj
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="coach-private-box">
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                          <strong style={{ fontSize: 11, letterSpacing: .5, color: '#f97316' }}>
                            🔒 NOTATKA TRENERA DO MECZU
                          </strong>
                          <button
                            type="button"
                            style={{ background: 'transparent', border: 0, color: '#fdba74', fontSize: 12, textDecoration: 'underline' }}
                            onClick={() => {
                              setEditingMatchNoteId(match.id)
                              setEditingMatchNoteText(match.coachPrivateNote ?? '')
                            }}
                          >
                            {match.coachPrivateNote ? 'Edytuj' : '+ Dodaj notatkę'}
                          </button>
                        </div>
                        <div style={{ marginTop: 4 }}>
                          {match.coachPrivateNote || <span style={{ opacity: 0.7 }}>Brak wpisanej notatki.</span>}
                        </div>
                      </div>
                    )}
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8, minWidth: 190 }}>
                    <label style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                      <input type="checkbox" checked={match.hideLineup === true}
                        onChange={event => {
                          const hideLineup = event.target.checked
                          updateMatchTactics(match.id, { hideLineup })
                        }} />
                      Ukryj pierwszy skład
                    </label>
                    <button
                      className="primary"
                      style={{ padding: '10px 14px', fontSize: 12 }}
                      onClick={() => startEditMatch(match, false)}
                    >
                      ⚽ Skład i zadania
                    </button>
                    {isPlannedMatch && (
                      <button
                        className="secondary"
                        style={{ padding: '8px 13px', fontSize: 12, color: '#86efac', borderColor: '#21634b' }}
                        onClick={() => startEditMatch(match, true)}
                      >
                        ✓ Rozlicz mecz (wynik i ➕/➖)
                      </button>
                    )}
                    <button
                      className="secondary"
                      style={{ padding: '8px 13px', fontSize: 12 }}
                      onClick={() => copySurveyLink(match.id)}
                    >
                      🔗 Kopiuj link meczu
                    </button>
                    <button
                      className="danger"
                      style={{ padding: '8px 13px', fontSize: 12 }}
                      onClick={() => deleteMatch(match.id)}
                    >
                      Usuń mecz
                    </button>
                  </div>
                </div>
                <details style={{ marginTop: 14 }}>
                  <summary style={{ cursor: 'pointer', fontWeight: 800 }}>Stałe fragmenty gry ({match.setPieces?.length ?? 0})</summary>
                  <SetPiecesBoard variants={match.setPieces ?? []} starters={startingPlayers.map(player => player.athlete)}
                    onChange={setPieces => updateMatchTactics(match.id, { setPieces })} />
                </details>
                {!isPlannedMatch && (
                  <details
                    className="slider-box"
                    style={{ marginTop: 14, padding: 14, background: '#111827', borderColor: '#374151' }}
                  >
                    <summary style={{ cursor: 'pointer', fontWeight: 800, color: '#fdba74' }}>
                      📊 Podsumowanie meczu — tablica SofaScore
                    </summary>
                    <div style={{ marginTop: 14 }}>
                      <div className="player-match-lineup">
                        <strong style={{ fontSize: 14 }}>
                          🟢 Skład meczowy · {match.formation && FORMATIONS[match.formation] ? match.formation : '1-4-3-3'}
                        </strong>
                        <div className="muted" style={{ fontSize: 11, marginTop: 4 }}>
                          Kliknij zawodnika na boisku lub ławce, aby zobaczyć jego odpowiedź i komentarz trenera.
                        </div>
                        <div className="pitch-board" style={{ marginTop: 10 }}>
                          <div className="pitch-box-top" />
                          <div className="pitch-half-line" />
                          <div className="pitch-center-circle" />
                          <div className="pitch-box-bottom" />
                          {summarySlots.map(slot => {
                            const player = startersBySlot[slot.id]
                            if (!player) {
                              return (
                                <div
                                  key={slot.id}
                                  className="pitch-node"
                                  style={{ left: `${slot.x}%`, top: `${slot.y}%` }}
                                >
                                  <div className="pitch-player-card empty">
                                    <span className="pitch-player-name">+ {slot.label}</span>
                                  </div>
                                </div>
                              )
                            }
                            const taskCount = player.stat.tacticalInstructions?.length ?? 0
                            const voteCount = mvpVoteCounts[player.athlete.id] ?? 0

                            return (
                              <button
                                type="button"
                                key={slot.id}
                                className="pitch-node"
                                style={{ left: `${slot.x}%`, top: `${slot.y}%` }}
                                onClick={() => {
                                  setPostMatchCommentTarget({ matchId: match.id, athleteId: player.athlete.id })
                                  setPostMatchCommentDraft(player.stat.coachMatchPlayerNote ?? '')
                                }}
                                aria-label={`Otwórz komentarz pomeczowy: ${player.athlete.name}`}
                              >
                                <div className="pitch-player-card">
                                  <span className="pitch-player-number">#{getAthleteShirtNumber(player.athlete)}</span>
                                  <span className="pitch-player-name">{getShortPlayerName(player.athlete.name)}</span>
                                  <span className="pitch-player-role">
                                    {slot.label} · {player.athlete.position}{player.stat.cleanSheet ? ' · 🧤' : ''}
                                  </span>
                                  <MatchStatsLine athlete={player.athlete} stat={player.stat} />
                                  <MatchMvpBadge
                                    voteCount={voteCount}
                                    isLeader={voteCount > 0 && voteCount === mvpLeaders.maxVotes}
                                  />
                                  {taskCount > 0 && (
                                    <span className="pitch-task-badge" title={`Zadania taktyczne: ${taskCount}`}>
                                      🎯{taskCount}
                                    </span>
                                  )}
                                </div>
                              </button>
                            )
                          })}
                        </div>

                        <div className="player-match-bench">
                          <strong style={{ fontSize: 13 }}>🪑 Ławka rezerwowych ({substitutePlayers.length})</strong>
                          {substitutePlayers.length === 0 ? (
                            <div className="muted" style={{ fontSize: 12, marginTop: 8 }}>
                              Brak rezerwowych przypisanych do tego meczu.
                            </div>
                          ) : (
                            <div className="player-match-bench-grid">
                              {substitutePlayers.map(({ athlete, stat }) => (
                                <button
                                  type="button"
                                  className="player-match-bench-card"
                                  key={athlete.id}
                                  onClick={() => {
                                    setPostMatchCommentTarget({ matchId: match.id, athleteId: athlete.id })
                                    setPostMatchCommentDraft(stat.coachMatchPlayerNote ?? '')
                                  }}
                                  aria-label={`Otwórz komentarz pomeczowy: ${athlete.name}`}
                                  style={{
                                    width: '100%',
                                    color: '#ffffff',
                                    textAlign: 'left',
                                    cursor: 'pointer'
                                  }}
                                >
                                  <div style={{ fontSize: 12, fontWeight: 800 }}>
                                    #{getAthleteShirtNumber(athlete)} · {getShortPlayerName(athlete.name)}
                                  </div>
                                  <div style={{ fontSize: 10, color: '#a1a1aa', marginTop: 2 }}>
                                    {athlete.position}{stat.cleanSheet ? ' · 🧤 Czyste konto' : ''}
                                  </div>
                                  <MatchStatsLine athlete={athlete} stat={stat} />
                                  <MatchMvpBadge
                                    voteCount={mvpVoteCounts[athlete.id] ?? 0}
                                    isLeader={
                                      (mvpVoteCounts[athlete.id] ?? 0) > 0 &&
                                      mvpVoteCounts[athlete.id] === mvpLeaders.maxVotes
                                    }
                                  />
                                </button>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>

                      <div style={{ fontSize: 11, color: '#86efac', fontWeight: 800, letterSpacing: 0.6, marginBottom: 4 }}>
                        📋 PEŁNA TABELA STATYSTYK I KOMENTARZY
                      </div>
                      <details style={{ marginTop: 8 }}>
                        <summary style={{ cursor: 'pointer', fontSize: 12, color: '#d4d4d8' }}>
                          Pokaż tabelaryczne statystyki składu i rezerwowych
                        </summary>
                        <div style={{ marginTop: 10 }}>
                          <div style={{ fontSize: 11, color: '#86efac', fontWeight: 800, letterSpacing: 0.6, marginBottom: 4 }}>
                            WYJŚCIOWY SKŁAD
                          </div>
                          {renderScoreboardRows(startingPlayers)}

                          <div style={{ fontSize: 11, color: '#fdba74', fontWeight: 800, letterSpacing: 0.6, margin: '16px 0 4px' }}>
                            ŁAWKA / REZERWOWI
                          </div>
                          {renderScoreboardRows(substitutePlayers)}
                        </div>
                      </details>

                      <div className="coach-feedback-box" style={{ marginTop: 14 }}>
                        <div style={{ fontSize: 11, color: '#f97316', fontWeight: 800, letterSpacing: 0.6 }}>
                          🏆 MVP MECZU
                        </div>
                        {mvpLeaders.leaders.length === 0 ? (
                          <div className="muted" style={{ fontSize: 12, marginTop: 5 }}>Nie oddano jeszcze głosów.</div>
                        ) : (
                          <div style={{ marginTop: 5, fontSize: 13, fontWeight: 800, color: '#86efac' }}>
                            {mvpLeaders.leaders.length > 1 ? 'Remis MVP: ' : 'MVP meczu: '}
                            {mvpLeaders.leaders.map(player => player.athlete.name).join(' • ')}
                          </div>
                        )}
                        {mvpVoteDetails.length > 0 && (
                          <details style={{ marginTop: 10 }}>
                            <summary style={{ cursor: 'pointer', color: '#d4d4d8', fontSize: 12 }}>
                              Zobacz, kto na kogo głosował ({mvpVoteDetails.length})
                            </summary>
                            <div style={{ display: 'grid', gap: 6, marginTop: 9 }}>
                              {mvpVoteDetails.map(vote => (
                                <div
                                  key={vote.voterAthleteId}
                                  style={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    flexWrap: 'wrap',
                                    gap: 7,
                                    padding: '7px 9px',
                                    borderRadius: 8,
                                    background: '#141211',
                                    fontSize: 12
                                  }}
                                >
                                  <strong>{vote.voter.name}</strong>
                                  <span className="muted">głosuje na →</span>
                                  <strong style={{ color: '#fdba74' }}>{vote.candidate.name}</strong>
                                  <span className="muted" style={{ marginLeft: 'auto', fontSize: 10 }}>
                                    {vote.changeCount === undefined
                                      ? 'zmiany: brak danych'
                                      : vote.changeCount > 0
                                        ? 'zmienił wybór 1×'
                                        : 'bez zmiany'}
                                  </span>
                                </div>
                              ))}
                            </div>
                          </details>
                        )}
                      </div>
                    </div>
                  </details>
                )}
              </div>
            )
              })}
            </>
          )}
        </section>
      )}

      {matchesSubTab === 'summary' && (
        <section className="panel">
          <div style={{ marginBottom: 16 }}>
            <h2 style={{ marginBottom: 4 }}>📊 Generator podsumowania meczów</h2>
            <p className="muted" style={{ fontSize: 13, margin: 0 }}>
              Zbierz wszystkie rozegrane mecze z wybranego okresu, niezależnie od ich rodzaju.
              Zapisane podsumowania nie są ponownie wliczane do statystyk.
            </p>
          </div>

          <div style={{ display: 'flex', alignItems: 'end', flexWrap: 'wrap', gap: 12 }}>
            <label style={{ minWidth: 170 }}>
              <span className="field-label">Data od</span>
              <input
                className="field"
                type="date"
                value={summaryStartDate}
                onChange={event => {
                  setSummaryStartDate(event.target.value)
                  setSummaryDraft(null)
                  setSummaryError('')
                }}
              />
            </label>
            <label style={{ minWidth: 170 }}>
              <span className="field-label">Data do</span>
              <input
                className="field"
                type="date"
                value={summaryEndDate}
                onChange={event => {
                  setSummaryEndDate(event.target.value)
                  setSummaryDraft(null)
                  setSummaryError('')
                }}
              />
            </label>
            <label style={{ minWidth: 180 }}>
              <span className="field-label">Formacja</span>
              <select
                className="field"
                value={summaryFormation}
                onChange={event => {
                  setSummaryFormation(event.target.value)
                  setSummaryDraft(null)
                  setSummaryError('')
                }}
              >
                {Object.keys(FORMATIONS).map(formation => (
                  <option key={formation} value={formation}>{formation}</option>
                ))}
              </select>
            </label>
            <button type="button" className="primary" onClick={generateMatchPeriodSummary}>
              Generuj podsumowanie
            </button>
          </div>

          {summaryError && (
            <div role="alert" style={{ marginTop: 14, color: '#fca5a5', fontSize: 13 }}>
              {summaryError}
            </div>
          )}

          {summaryDraft && (
            <div style={{ marginTop: 20 }}>
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
                  gap: 10,
                  marginBottom: 14
                }}
              >
                <div className="test-card">
                  <strong>{summaryDraft.sourceMatchCount}</strong>
                  <div className="muted" style={{ fontSize: 12 }}>Rozegrane mecze</div>
                </div>
                <div className="test-card">
                  <strong>{summaryDraft.playerStats.length}</strong>
                  <div className="muted" style={{ fontSize: 12 }}>Zawodnicy</div>
                </div>
                <div className="test-card">
                  <strong>
                    {summaryDraft.averageRating === null ? '—' : summaryDraft.averageRating.toFixed(1)}
                  </strong>
                  <div className="muted" style={{ fontSize: 12 }}>
                    Średnia ocena okresu ({summaryDraft.ratingSamples} ocen)
                  </div>
                </div>
              </div>

              <label style={{ display: 'block', maxWidth: 240 }}>
                <span className="field-label">Wynik zbiorczy (możesz skorygować)</span>
                <input
                  className="field"
                  value={summaryResultInput}
                  onChange={event => {
                    setSummaryResultInput(event.target.value)
                    setSummaryError('')
                  }}
                  inputMode="numeric"
                  aria-label="Edytowalny wynik zbiorczy"
                />
              </label>
              {summaryDraft.scoredMatchesCount < summaryDraft.sourceMatchCount && (
                <p className="muted" style={{ fontSize: 12, marginTop: 8 }}>
                  Wynik udało się odczytać z {summaryDraft.scoredMatchesCount} z {summaryDraft.sourceMatchCount} meczów.
                  Sprawdź lub popraw wynik przed zapisem.
                </p>
              )}

              <div style={{ overflowX: 'auto', marginTop: 16 }}>
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>#</th>
                      <th>Zawodnik</th>
                      <th>Rola</th>
                      <th>Minuty</th>
                      <th>Gole</th>
                      <th>Asysty</th>
                      <th>Czyste konta</th>
                      <th>Śr. ocena</th>
                    </tr>
                  </thead>
                  <tbody>
                    {summaryDraft.playerStats.map((stat, index) => {
                      const athlete = athletes.find(item => item.id === stat.athleteId)
                      const bodyPartGoals = (stat.goalBodyParts ?? [])
                        .filter((part): part is GoalBodyPart => part !== null)
                        .map(part =>
                          part === 'head'
                            ? 'głowa'
                            : part === 'leftLeg'
                              ? 'lewa noga'
                              : 'prawa noga'
                        )
                        .join(', ')
                      return (
                        <tr key={stat.athleteId}>
                          <td>{index + 1}</td>
                          <td>{athlete?.name ?? `Zawodnik ${stat.athleteId}`}</td>
                          <td>
                            {stat.role === 'starter'
                              ? `Podstawowy · ${stat.pitchRoleLabel ?? ''}`
                              : 'Ławka'}
                          </td>
                          <td>{stat.minutes}</td>
                          <td>
                            {stat.goals}
                            {bodyPartGoals && (
                              <span className="muted" style={{ display: 'block', fontSize: 10 }}>
                                {bodyPartGoals}
                              </span>
                            )}
                          </td>
                          <td>{stat.assists}</td>
                          <td>{stat.periodCleanSheets ?? (stat.cleanSheet ? 1 : 0)}</td>
                          <td>
                            {stat.periodAverageRating === undefined
                              ? '—'
                              : stat.periodAverageRating.toFixed(1)}
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 16 }}>
                <button type="button" className="primary" onClick={saveMatchPeriodSummary}>
                  Zapisz podsumowanie
                </button>
                <button
                  type="button"
                  className="secondary"
                  onClick={() => {
                    setSummaryDraft(null)
                    setSummaryResultInput('')
                    setSummaryError('')
                  }}
                >
                  Odrzuć podgląd
                </button>
              </div>
            </div>
          )}
        </section>
      )}

      {/* ZAKŁADKA 2: KREATOR SKŁADU (BOISKO 580PX + RÓWNA ŁAWKA + MODAL PO KLIKNIĘCIU) */}
      {matchesSubTab === 'builder' && (
        <section className="panel">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
            <div>
              <h2 style={{ marginBottom: 4 }}>
                {editingMatchId !== null ? `✏️ Edycja meczu: vs ${matchOpponent}` : '⚽ Nowy mecz — Kreator składu'}
              </h2>
              <p className="muted" style={{ fontSize: 13, margin: 0 }}>
                Kliknij zawodnika na boisku lub ławce, aby w okienku na środku ekranu wpisać mu <strong>zadania taktyczne</strong> lub statystyki.
              </p>
            </div>
            <button
              type="button"
              className="secondary"
              onClick={() => setMatchesSubTab('list')}
            >
              ← Wróć do listy meczów
            </button>
          </div>

          {athletes.length === 0 ? (
            <div className="empty-state">
              Najpierw dodaj zawodników w zakładce <strong>Zawodnicy</strong>.
            </div>
          ) : (
            <>
              <div className="test-grid" style={{ marginTop: 16 }}>
                <label>
                  <span className="muted">Data meczu</span>
                  <input
                    className="field"
                    type="date"
                    value={matchDate}
                    onChange={e => setMatchDate(e.target.value)}
                  />
                </label>
                <label>
                  <span className="muted">Godzina</span>
                  <input
                    className="field"
                    type="time"
                    value={matchTime}
                    onChange={e => setMatchTime(e.target.value)}
                  />
                </label>
                <label>
                  <span className="muted">Rodzaj meczu</span>
                  <select
                    className="field"
                    value={matchType}
                    onChange={e => setMatchType(e.target.value as 'league' | 'friendly')}
                  >
                    <option value="league">🏆 Mecz ligowy</option>
                    <option value="friendly">🤝 Sparing</option>
                  </select>
                </label>
                <label>
                  <span className="muted">Godzina zbiórki</span>
                  <input
                    className="field"
                    type="time"
                    value={matchMeetingTime}
                    onChange={e => setMatchMeetingTime(e.target.value)}
                  />
                </label>
                <label>
                  <span className="muted">Miejsce rozegrania meczu</span>
                  <input
                    className="field"
                    value={matchLocation}
                    onChange={e => setMatchLocation(e.target.value)}
                    placeholder="Np. Stadion Rudzik, boisko główne"
                  />
                </label>
                <label>
                  <span className="muted">Przeciwnik</span>
                  <input
                    className="field"
                    value={matchOpponent}
                    onChange={e => setMatchOpponent(e.target.value)}
                    placeholder="Np. Orzeł Rzeszów"
                  />
                </label>
                <label>
                  <span className="muted">Etap meczu</span>
                  <select
                    className="field"
                    value={matchStatus}
                    onChange={e => setMatchStatus(e.target.value as 'planned' | 'completed')}
                  >
                    <option value="planned">⏳ Zaplanowany (przed meczem)</option>
                    <option value="completed">✓ Rozegrany (po meczu)</option>
                  </select>
                </label>
                {matchStatus === 'completed' && (
                  <label>
                    <span className="muted">Wynik meczu</span>
                    <input
                      className="field"
                      value={matchResult}
                      onChange={e => setMatchResult(e.target.value)}
                      placeholder="Np. 3:1"
                    />
                  </label>
                )}
              </div>

              <label style={{ display: 'block', marginTop: 16 }}>
                <span className="muted">Opis meczu (widoczny dla zawodników)</span>
                <textarea className="field" rows={3} maxLength={2000} value={matchDescription} onChange={e => setMatchDescription(e.target.value)} />
              </label>
              <label style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 12 }}>
                <input type="checkbox" checked={matchHideLineup} onChange={event => setMatchHideLineup(event.target.checked)} />
                Ukryj pierwszy skład przed zawodnikami
              </label>

              <div className="lineup-builder-grid">
                {/* LEWA KOLUMNA: WYSOKIE BOISKO TAKTYCZNE (580px) */}
                <div className="test-card" style={{ marginTop: 0, padding: 16, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap', marginBottom: 12 }}>
                      <div>
                        <strong style={{ fontSize: 15 }}>🟢 Pierwszy skład ({Object.keys(startersMapBySlot).length}/11)</strong>
                        <div className="small-label">Kliknij kartę gracza, aby otworzyć zadania i komentarz</div>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <span className="small-label">Formacja:</span>
                        <select
                          className="field"
                          style={{ marginTop: 0, padding: '6px 10px', width: 'auto', fontSize: 13, fontWeight: 700 }}
                          value={matchFormation}
                          onChange={e => handleFormationChange(e.target.value)}
                        >
                          {Object.keys(FORMATIONS).map(fKey => (
                            <option key={fKey} value={fKey}>
                              {fKey}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div className="pitch-board">
                      <div className="pitch-box-top" />
                      <div className="pitch-half-line" />
                      <div className="pitch-center-circle" />
                      <div className="pitch-box-bottom" />

                      {currentSlots.map(slot => {
                        const assignedAthlete = startersMapBySlot[slot.id]
                        const assignedStat = assignedAthlete
                          ? matchDraftStats[assignedAthlete.id]
                          : undefined
                        const isSlotActive = activePitchSlotId === slot.id
                        const taskCount = assignedStat?.tacticalInstructions?.length ?? 0
                        const assignedMatchStat: MatchPlayerStat | undefined =
                          assignedAthlete && assignedStat
                            ? {
                                athleteId: assignedAthlete.id,
                                minutes: Number(assignedStat.minutes) || 0,
                                goals: Number(assignedStat.goals) || 0,
                                assists: Number(assignedStat.assists) || 0,
                                cleanSheet: assignedStat.cleanSheet,
                                coachMatchGameRating: Number(assignedStat.coachGame) || 6,
                                coachMatchEngagementRating: Number(assignedStat.coachEngagement) || 6,
                                coachMatchBeyondScaleBonus: Number(assignedStat.beyondBonus) || 0,
                                tacticalInstructions: assignedStat.tacticalInstructions
                              }
                            : undefined

                        return (
                          <button
                            key={slot.id}
                            type="button"
                            className="pitch-node"
                            style={{ left: `${slot.x}%`, top: `${slot.y}%` }}
                            onClick={() => {
                              setActivePitchSlotId(slot.id)
                              if (assignedAthlete) {
                                setMatchModalAthleteId(assignedAthlete.id)
                              }
                            }}
                          >
                            <div
                              className={`pitch-player-card ${!assignedAthlete ? 'empty' : ''} ${
                                          isSlotActive ? 'selected-slot' : ''
                                        }`}
                            >
                              {assignedAthlete ? (
                                <>
                                  <span className="pitch-player-number">#{getAthleteShirtNumber(assignedAthlete)}</span>
                                  <span className="pitch-player-name">{getShortPlayerName(assignedAthlete.name)}</span>
                                  <span className="pitch-player-role">{slot.label} · {assignedAthlete.position}</span>
                                  {matchStatus === 'completed' && assignedMatchStat && (
                                    <MatchStatsLine athlete={assignedAthlete} stat={assignedMatchStat} />
                                  )}
                                </>
                              ) : (
                                <span className="pitch-player-name">+ {slot.label}</span>
                              )}
                              {taskCount > 0 && (
                                <span className="pitch-task-badge" title={`Zadania taktyczne: ${taskCount}`}>
                                  🎯{taskCount}
                                </span>
                              )}
                            </div>
                          </button>
                        )
                      })}
                    </div>
                  </div>

                  {/* Szybkie przypisanie / zmiana zawodnika na aktywnej pozycji */}
                  {activePitchSlotId && (() => {
                    const selectedSlotObj = currentSlots.find(s => s.id === activePitchSlotId)
                    if (!selectedSlotObj) return null
                    const currentHolder = startersMapBySlot[selectedSlotObj.id]
                    const candidates = getPitchSlotCandidates(
                      currentHolder?.inactive ? [...activeAthletes, currentHolder] : activeAthletes,
                      matchDraftStats,
                      currentHolder?.id
                    )

                    return (
                      <div style={{
                        marginTop: 12,
                        padding: '10px 12px',
                        borderRadius: 10,
                        background: '#141211',
                        border: '1px solid #382c26',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: 8,
                        flexWrap: 'wrap'
                      }}>
                        <div style={{ fontSize: 12 }}>
                          Pozycja <strong style={{ color: '#f97316' }}>{selectedSlotObj.label}</strong>:
                        </div>
                        <div style={{ display: 'flex', gap: 6, alignItems: 'center', flexWrap: 'wrap' }}>
                          <select
                            className="field"
                            style={{ marginTop: 0, padding: '6px 10px', fontSize: 12, width: 'auto', minWidth: 175 }}
                            value={currentHolder ? String(currentHolder.id) : ''}
                            onChange={e => {
                              const val = Number(e.target.value)
                              if (val) assignPlayerToPitchSlot(selectedSlotObj, val, false)
                            }}
                          >
                            <option value="">-- Wybierz zawodnika --</option>
                            {positions.map(positionOption => {
                              const athletesAtPosition = candidates.filter(
                                athlete => athlete.position === positionOption
                              )

                              return athletesAtPosition.length > 0 ? (
                                <optgroup key={positionOption} label={positionOption}>
                                  {athletesAtPosition.map(athlete => (
                                    <option key={athlete.id} value={athlete.id}>
                                      {athlete.name}
                                    </option>
                                  ))}
                                </optgroup>
                              ) : null
                            })}
                          </select>
                          {currentHolder && (
                            <>
                              <button
                                type="button"
                                className="primary"
                                style={{ padding: '6px 10px', fontSize: 11 }}
                                onClick={() => setMatchModalAthleteId(currentHolder.id)}
                              >
                                🎯 Zadania
                              </button>
                              <button
                                type="button"
                                className="secondary"
                                style={{ padding: '6px 10px', fontSize: 11 }}
                                onClick={() => assignPlayerToBench(currentHolder.id, false)}
                              >
                                Na ławkę
                              </button>
                            </>
                          )}
                        </div>
                      </div>
                    )
                  })()}

                  <div className="test-card" style={{ marginTop: 14, padding: 16 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <strong style={{ fontSize: 14 }}>🪑 Ławka rezerwowych ({benchAthletes.length})</strong>
                      <span className="small-label">Kliknij gracza → zadania i komentarz</span>
                    </div>

                    {benchAthletes.length === 0 ? (
                      <div className="muted" style={{ fontSize: 12, marginTop: 10 }}>
                        Brak zawodników na ławce rezerwowych.
                      </div>
                    ) : (
                      <div className="bench-scroll-grid">
                        {benchAthletes.map(bAth => {
                          const bStat = matchDraftStats[bAth.id]
                          const bTasks = bStat?.tacticalInstructions?.length ?? 0
                          const benchMatchStat: MatchPlayerStat | undefined = bStat
                            ? {
                                athleteId: bAth.id,
                                minutes: Number(bStat.minutes) || 0,
                                goals: Number(bStat.goals) || 0,
                                assists: Number(bStat.assists) || 0,
                                cleanSheet: bStat.cleanSheet,
                                coachMatchGameRating: Number(bStat.coachGame) || 6,
                                coachMatchEngagementRating: Number(bStat.coachEngagement) || 6,
                                coachMatchBeyondScaleBonus: Number(bStat.beyondBonus) || 0,
                                tacticalInstructions: bStat.tacticalInstructions
                              }
                            : undefined

                          return (
                            <div
                              key={bAth.id}
                              className="bench-card"
                              onClick={() => setMatchModalAthleteId(bAth.id)}
                              style={{ cursor: 'pointer' }}
                            >
                              <div style={{ minWidth: 0, textAlign: 'left', flex: 1 }}>
                                <div style={{ fontSize: 12, fontWeight: 700, color: '#ffffff', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                  #{getAthleteShirtNumber(bAth)} · {getShortPlayerName(bAth.name)}
                                </div>
                                <div style={{ fontSize: 10, color: '#a1a1aa' }}>
                                  {bAth.position}{bTasks > 0 ? ` · 🎯 ${bTasks}` : ''}
                                </div>
                                {matchStatus === 'completed' && benchMatchStat && (
                                  <MatchStatsLine athlete={bAth} stat={benchMatchStat} />
                                )}
                              </div>

                              <button
                                type="button"
                                style={{
                                  background: 'transparent',
                                  border: 0,
                                  color: '#fca5a5',
                                  fontSize: 12,
                                  padding: '2px 4px'
                                }}
                                title="Usuń ze składu"
                                onClick={e => {
                                  e.stopPropagation()
                                  removePlayerFromSquad(bAth.id)
                                }}
                              >
                                ✕
                              </button>
                            </div>
                          )
                        })}
                      </div>
                    )}
                  </div>
                </div>

                {/* PRAWA KOLUMNA: DOSTĘPNA KADRA */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: 14, justifyContent: 'space-between' }}>
                  <div className="test-card" style={{ marginTop: 0, padding: 16 }}>
                    <strong style={{ fontSize: 14 }}>📋 Dostępna kadra ({availableAthletes.length})</strong>
                    <div className="small-label" style={{ marginTop: 2, marginBottom: 8 }}>
                      Dodaj na wybraną pozycję na boisku lub na ławkę:
                    </div>

                    {availableAthletes.length === 0 ? (
                      <div className="muted" style={{ fontSize: 12 }}>
                        Wszyscy zawodnicy są już przypisani.
                      </div>
                    ) : (
                      <div style={{ maxHeight: 245, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 6, paddingRight: 4 }}>
                        {availableAthletes.map(avAth => {
                          const targetSlot =
                            currentSlots.find(s => s.id === activePitchSlotId) ??
                            currentSlots.find(s => !startersMapBySlot[s.id]) ??
                            currentSlots[0]

                          return (
                            <div
                              key={avAth.id}
                              style={{
                                display: 'flex',
                                justifyContent: 'space-between',
                                alignItems: 'center',
                                gap: 8,
                                padding: '6px 8px',
                                borderRadius: 8,
                                background: '#141211',
                                border: '1px solid #26201d'
                              }}
                            >
                              <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
                                <div className="pitch-circle" style={{ width: 28, height: 28, fontSize: 10, flexShrink: 0, borderColor: '#52525b', boxShadow: 'none' }}>
                                  {getPlayerInitials(avAth.name)}
                                </div>
                                <div style={{ minWidth: 0 }}>
                                  <div style={{ fontSize: 12, fontWeight: 700, color: '#ffffff', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                    {avAth.name}
                                  </div>
                                  <div style={{ fontSize: 10, color: '#a1a1aa' }}>{avAth.position}</div>
                                </div>
                              </div>

                              <div style={{ display: 'flex', gap: 5, flexShrink: 0 }}>
                                {targetSlot && (
                                  <button
                                    type="button"
                                    className="secondary"
                                    style={{ padding: '4px 8px', fontSize: 11, borderColor: '#f97316', color: '#fdba74' }}
                                    onClick={() => assignPlayerToPitchSlot(targetSlot, avAth.id, false)}
                                  >
                                    + {targetSlot.label}
                                  </button>
                                )}
                                <button
                                  type="button"
                                  className="secondary"
                                  style={{ padding: '4px 8px', fontSize: 11 }}
                                  onClick={() => assignPlayerToBench(avAth.id, false)}
                                >
                                  + Ławka
                                </button>
                              </div>
                            </div>
                          )
                        })}
                      </div>
                    )}
                  </div>
                </div>
              </div>

              <label style={{ display: 'block', marginTop: 18 }}>
                <span style={{ color: '#fdba74', fontWeight: 700, fontSize: 13 }}>
                  🔒 Prywatna notatka trenera do całego meczu (tylko dla Ciebie)
                </span>
                <textarea
                  className="field"
                  rows={2}
                  value={matchCoachNote}
                  onChange={e => setMatchCoachNote(e.target.value)}
                  placeholder="Np. Założenia taktyczne, plan na stałe fragmenty gry..."
                />
              </label>

              <div style={{ marginTop: 20, display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                <button className="primary" onClick={() => saveMatch()}>
                  {editingMatchId !== null
                    ? '✓ Zapisz zmiany w meczu'
                    : matchStatus === 'planned'
                      ? '⏳ Zapisz zaplanowany mecz i skład'
                      : '+ Zapisz rozegrany mecz'}
                </button>
                {matchStatus === 'completed' && (
                  <button
                    type="button"
                    className="secondary"
                    style={{ color: '#fdba74' }}
                    onClick={toggleCleanSheetForDefendersAndGk}
                  >
                    🧤 Czyste konto (GK + OBR)
                  </button>
                )}
                {matchStatus === 'planned' && (
                  <button
                    type="button"
                    className="secondary"
                    style={{ color: '#86efac', borderColor: '#21634b' }}
                    onClick={() => saveMatch('completed')}
                  >
                    ✓ Zapisz od razu jako Rozegrany
                  </button>
                )}
                <button
                  type="button"
                  className="secondary"
                  onClick={() => {
                    resetMatchForm()
                    setMatchesSubTab('list')
                  }}
                >
                  Anuluj
                </button>
              </div>
            </>
          )}
        </section>
      )}
    </>
  )
}
