import { PLAYER_PORTAL_CSS } from '@/styles/playerPortalCss'
import type { AppController } from '@/hooks/useAppController'
import { PlayerReturnToPlay } from '@/views/ReturnToPlay/ReturnToPlay'
import { PlayerTestComment } from '@/views/SportTests/PlayerTestComment'
import { SetPiecesBoard } from '@/views/Matches/SetPiecesBoard'
import { MatchMvpBadge } from '@/components/shared/MatchMvpBadge'
import { MatchStatsLine } from '@/components/shared/MatchStatsLine'
import { PlayerSilhouette } from '@/components/shared/PlayerSilhouette'
import { BODY_PART_LABELS } from '@/constants/bodyParts'
import { } from '@/constants/menu'
import { positions } from '@/constants/positions'
import { SEASON_GOAL_METRICS } from '@/constants/seasonGoals'
import { TEST_CATEGORY_LABELS } from '@/constants/tests'
import type { Athlete } from '@/types/athlete'
import type { PlayerTestSummary, TestCategoryFilter } from '@/types/test'
import { getAthleteShirtNumber, getShortPlayerName } from '@/utils/athletes'
import { getWeekRangeForDate } from '@/utils/dates'
import { getFormStatusInfo, normalizeFormScore } from '@/utils/formScore'
import { formatNumber } from '@/utils/format'
import { getMatchLineup, getMatchMvpLeaders, getMatchMvpVoteCounts, getSortedMatchPlayers, isRoundSummaryMatch } from '@/utils/matchStats'
import { getSportTestCategory } from '@/utils/sportTests'

export function PlayerPortal({ ctx }: { ctx: AppController }) {
  const { activeAthletes, activeChallenges, athletes, castMatchMvpVote, challenges, cloudErrorMsg, cloudStatus, completedMatchesOnly, getAsymmetryColor, getAvatarBodyPartTestResults, getAvatarGoalTotals, getMeasurementAnalysis, getPreviousRoundFormForAthlete, getRankingRows, handlePlayerChallengePhotoUpload, handlePortalLogin, individualNorms, loggedInAthleteId, logoutFromPlayerPortal, matches, measurements, openStatsConsentInfo, overallRatingRows, pinAttemptInput, pinError, pinModalOpen, playerChallengeCompleted, playerChallengeId, playerChallengeNote, playerChallengePhoto, playerChallengeValue, playerDisplayNameDraft, playerOpenTestEntryId, playerPortalTab, playerSessionDrafts, playerShirtNumberDraft, playerTestAttemptsInput, playerTestCategoryFilter, playerTestDateInput, playerTestLeftInput, playerTestRightInput, playerTrainWeekStart, portalLoginAthleteId, portalLoginError, portalLoginPinInput, previewImage, renderNormStatus, renderSharedMonthCalendar, renderStatsConsentModal, renderToast, requestCoachPanelAccess, returnToPlay, savePlayerAvatarProfile, savePlayerSeasonGoals, seasonGoalDraft, seasonStatsByAthlete, selectedAvatarBodyPart, setPinAttemptInput, setPinModalOpen, setPlayerChallengeCompleted, setPlayerChallengeId, setPlayerChallengeNote, setPlayerChallengePhoto, setPlayerChallengeValue, setPlayerDisplayNameDraft, setPlayerOpenTestEntryId, setPlayerPortalTab, setPlayerSessionDrafts, setPlayerShirtNumberDraft, setPlayerTestAttemptsInput, setPlayerTestCategoryFilter, setPlayerTestDateInput, setPlayerTestLeftInput, setPlayerTestRightInput, setPlayerTrainWeekStart, setPlayerTrainingSessionPresence, setPortalLoginAthleteId, setPortalLoginError, setPortalLoginPinInput, setPreviewImage, setSeasonGoalDraft, setSelectedAvatarBodyPart, setSurveyEngagement, setSurveyFatigue, setSurveyGameRating, setSurveyMatchId, setSurveyPlayerNote, submitPlayerChallenge, submitPlayerSelfTestMeasurement, submitPlayerSessionFeedback, submitPlayerSurvey, surveyEngagement, surveyFatigue, surveyGameRating, surveyMatchId, surveyPlayerNote, syncPlayerDraftForMatch, tests, trainingNotes, verifyCoachPinAndExitSurvey, weeklyRatings } = ctx

  const activeAthleteObj =
    loggedInAthleteId !== null
      ? athletes.find(a => a.id === loggedInAthleteId) ?? null
      : null

  const loggedInOverallInfo = activeAthleteObj
    ? overallRatingRows.find(r => r.athleteId === activeAthleteObj.id) ?? null
    : null

  const loggedInAthleteHistory = activeAthleteObj
    ? weeklyRatings
        .map(w => {
          const entry = w.entries.find(e => e.athleteId === activeAthleteObj.id)
          return entry
            ? {
                weekId: w.id,
                label: w.label,
                weekStart: w.weekStart,
                weekEnd: w.weekEnd,
                groupAverage: w.groupAverage,
                entry
              }
            : null
        })
        .filter((item): item is NonNullable<typeof item> => item !== null)
    : []

  const lastWeekRatingItem = loggedInAthleteHistory[0] ?? null
  const lastWeekFormScore = lastWeekRatingItem
    ? normalizeFormScore(lastWeekRatingItem.entry.displayRating ?? lastWeekRatingItem.entry.finalRating)
    : null
  const lastWeekFormStatus = lastWeekFormScore !== null ? getFormStatusInfo(lastWeekFormScore) : null

  const overallFormScore = loggedInOverallInfo ? loggedInOverallInfo.overallRating : null
  const overallFormStatus = overallFormScore !== null ? getFormStatusInfo(overallFormScore) : null

  const prevRoundInfo = activeAthleteObj ? getPreviousRoundFormForAthlete(activeAthleteObj) : null
  const prevRoundStatus =
    prevRoundInfo && prevRoundInfo.score !== null ? getFormStatusInfo(prevRoundInfo.score) : null

  const playerCompletedMatches = activeAthleteObj
    ? completedMatchesOnly.filter(
        m =>
          m.playerStats.some(
            ps =>
              ps.athleteId === activeAthleteObj.id &&
              ((ps.minutes ?? 0) > 0 || ps.goals > 0 || ps.assists > 0 || ps.cleanSheet || ps.role === 'starter')
          )
      )
    : []

  const loggedInMatchesCount = playerCompletedMatches.length

  const loggedInMinutesCount = playerCompletedMatches.reduce((sum, m) => {
    const st = m.playerStats.find(ps => ps.athleteId === activeAthleteObj!.id)
    return sum + (st?.minutes ?? 0)
  }, 0)

  const loggedInGoalsCount = playerCompletedMatches.reduce((sum, m) => {
    const st = m.playerStats.find(ps => ps.athleteId === activeAthleteObj!.id)
    return sum + (st?.goals ?? 0)
  }, 0)

  const loggedInAssistsCount = playerCompletedMatches.reduce((sum, m) => {
    const st = m.playerStats.find(ps => ps.athleteId === activeAthleteObj!.id)
    return sum + (st?.assists ?? 0)
  }, 0)

  const loggedInCleanSheetsCount = playerCompletedMatches.reduce((sum, m) => {
    const st = m.playerStats.find(ps => ps.athleteId === activeAthleteObj!.id)
    return sum + (st?.cleanSheet ? 1 : 0)
  }, 0)
  const loggedInSeasonStats = activeAthleteObj
    ? seasonStatsByAthlete.get(activeAthleteObj.id)
    : undefined

  const avatarGoalTotals = activeAthleteObj
    ? getAvatarGoalTotals(activeAthleteObj.id)
    : { head: 0, leftLeg: 0, rightLeg: 0 }
  const avatarBodyPartTestResults =
    activeAthleteObj && selectedAvatarBodyPart
      ? getAvatarBodyPartTestResults(activeAthleteObj.id, selectedAvatarBodyPart)
      : []

  const isPlayerDefenderOrGk =
    activeAthleteObj?.position === 'Bramkarz' || activeAthleteObj?.position === 'Obrońca'

  const matchEngCoachList = activeAthleteObj
    ? playerCompletedMatches
        .map(m => m.playerStats.find(ps => ps.athleteId === activeAthleteObj.id)?.coachMatchEngagementRating)
        .filter((v): v is number => typeof v === 'number' && Number.isFinite(v))
    : []
  const avgMatchEngCoach =
    matchEngCoachList.length > 0
      ? matchEngCoachList.reduce((a, b) => a + b, 0) / matchEngCoachList.length
      : null

  const matchEngSelfList = activeAthleteObj
    ? playerCompletedMatches
        .map(m => m.playerStats.find(ps => ps.athleteId === activeAthleteObj.id)?.engagement)
        .filter((v): v is number => typeof v === 'number' && Number.isFinite(v))
    : []
  const avgMatchEngSelf =
    matchEngSelfList.length > 0
      ? matchEngSelfList.reduce((a, b) => a + b, 0) / matchEngSelfList.length
      : null

  const trainEngCoachList = activeAthleteObj
    ? trainingNotes
        .filter(t => (t.status ?? 'completed') === 'completed')
        .map(t => {
          const rec = t.attendance?.find(a => a.athleteId === activeAthleteObj.id)
          return rec?.present && typeof rec.coachEngagement === 'number' ? rec.coachEngagement : null
        })
        .filter((v): v is number => v !== null)
    : []
  const avgTrainEngCoach =
    trainEngCoachList.length > 0
      ? trainEngCoachList.reduce((a, b) => a + b, 0) / trainEngCoachList.length
      : null

  const perSessionSelfEngList = activeAthleteObj
    ? trainingNotes
        .filter(t => (t.status ?? 'completed') === 'completed')
        .map(t => t.attendance?.find(a => a.athleteId === activeAthleteObj.id)?.playerSelfEngagement)
        .filter((v): v is number => typeof v === 'number' && Number.isFinite(v))
    : []

  const avgTrainEngSelf =
    perSessionSelfEngList.length > 0
      ? perSessionSelfEngList.reduce((a, b) => a + b, 0) / perSessionSelfEngList.length
      : null

  const completedTrainingSessions = activeAthleteObj
    ? trainingNotes.filter(
        t =>
          (t.status ?? 'completed') === 'completed' &&
          Array.isArray(t.attendance) &&
          t.attendance.some(a => a.athleteId === activeAthleteObj.id)
      )
    : []

  let totalAttendedTrainings = 0
  let totalPlannedTrainings = 0
  if (completedTrainingSessions.length > 0 && activeAthleteObj) {
    totalPlannedTrainings = completedTrainingSessions.length
    totalAttendedTrainings = completedTrainingSessions.filter(t =>
      t.attendance?.some(a => a.athleteId === activeAthleteObj.id && a.present)
    ).length
  } else {
    totalAttendedTrainings = loggedInAthleteHistory.reduce(
      (sum, item) => sum + (item.entry.attendedSessions ?? 0),
      0
    )
    totalPlannedTrainings = loggedInAthleteHistory.reduce(
      (sum, item) => sum + (item.entry.plannedSessions ?? 0),
      0
    )
  }
  const attendancePercentage =
    totalPlannedTrainings > 0
      ? Math.round((totalAttendedTrainings / totalPlannedTrainings) * 100)
      : null

  const playerTestSummaries: PlayerTestSummary[] = activeAthleteObj
    ? tests
        .map((test): PlayerTestSummary | null => {
          const myMeasurements = measurements
            .filter(m => m.athleteId === activeAthleteObj.id && m.testId === test.id)
            .sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id)

          const latest = myMeasurements[0] ?? null
          const latestAnalysis = latest ? getMeasurementAnalysis(latest, test) : null
          const normKey = `${activeAthleteObj.id}-${test.id}`
          const activeNorm = individualNorms[normKey] ?? test.teamNorm

          if (test.type === 'single') {
            const ranking = getRankingRows(test, 'single')
            const myRankRow = ranking.find(r => r.athleteId === activeAthleteObj.id)
            return {
              kind: 'single',
              test,
              latestDate: latest ? latest.date : null,
              bestValue: myRankRow ? myRankRow.value : (latestAnalysis?.best ?? null),
              norm: activeNorm,
              place: myRankRow?.place ?? null,
              totalParticipants: ranking.length,
              gapToAhead: myRankRow?.gap ?? null,
              lastEnteredByPlayer: latest?.enteredByPlayer
            }
          }

          const leftRank = getRankingRows(test, 'left')
          const rightRank = getRankingRows(test, 'right')
          const asymRank = getRankingRows(test, 'asymmetry')
          const myLeft = leftRank.find(r => r.athleteId === activeAthleteObj.id)
          const myRight = rightRank.find(r => r.athleteId === activeAthleteObj.id)
          const myAsym = asymRank.find(r => r.athleteId === activeAthleteObj.id)
          return {
            kind: 'bilateral',
            test,
            latestDate: latest ? latest.date : null,
            leftBest: myLeft ? myLeft.value : (latestAnalysis?.left ?? null),
            rightBest: myRight ? myRight.value : (latestAnalysis?.right ?? null),
            asymmetryBest: myAsym ? myAsym.value : (latestAnalysis?.asymmetry ?? null),
            norm: activeNorm,
            leftPlace: myLeft?.place ?? null,
            rightPlace: myRight?.place ?? null,
            asymPlace: myAsym?.place ?? null,
            totalParticipants: Math.max(leftRank.length, rightRank.length, asymRank.length),
            lastEnteredByPlayer: latest?.enteredByPlayer
          }
        })
        .filter((item): item is PlayerTestSummary => item !== null)
    : []
  const visiblePlayerTestSummaries = playerTestSummaries.filter(
    item => playerTestCategoryFilter === 'all' ||
      getSportTestCategory(item.test) === playerTestCategoryFilter
  )

  const playerEligibleMatches = activeAthleteObj
    ? matches.filter(
        m =>
          !isRoundSummaryMatch(m) &&
          m.playerStats.some(ps => ps.athleteId === activeAthleteObj.id)
      )
    : []

  const activeSurveyMatch =
    playerEligibleMatches.find(m => m.id === Number(surveyMatchId)) ??
    playerEligibleMatches[0] ??
    null

  const activeMatchPlayerStat =
    activeAthleteObj && activeSurveyMatch
      ? activeSurveyMatch.playerStats.find(ps => ps.athleteId === activeAthleteObj.id) ?? null
      : null

  const selectedPlayerChallenge = challenges.find(c => c.id === Number(playerChallengeId))

  const playerTrainWeekRange = getWeekRangeForDate(playerTrainWeekStart)
  const weekTrainingsForPlayer = trainingNotes
    .filter(
      t =>
        t.date >= playerTrainWeekRange.weekStart &&
        t.date <= playerTrainWeekRange.weekEnd
    )
    .sort((a, b) => a.date.localeCompare(b.date))
  const winningTeamsForPlayer = weekTrainingsForPlayer
    .filter(
      session =>
        (session.status ?? 'completed') === 'completed' &&
        session.winningTeamEnabled
    )
    .map(session => ({
    session,
    winners: (session.attendance ?? [])
      .filter(record => record.present && record.winner)
      .map(record => athletes.find(athlete => athlete.id === record.athleteId))
      .filter((athlete): athlete is Athlete => Boolean(athlete))
    }))

  const currentHeaderForm = lastWeekFormStatus ?? overallFormStatus ?? prevRoundStatus

  return (
    <div
      className="app-shell"
      style={{ padding: 'clamp(16px, 4vw, 28px) clamp(10px, 4vw, 16px)' }}
    >
      <style>{PLAYER_PORTAL_CSS}</style>

      {previewImage && (
        <div className="lightbox-overlay" onClick={() => setPreviewImage(null)}>
          <img src={previewImage} alt="Podgląd konspektu" className="lightbox-img" />
        </div>
      )}

      {pinModalOpen && (
        <div className="pin-overlay" onClick={() => setPinModalOpen(false)}>
          <div className="pin-card" onClick={e => e.stopPropagation()}>
            <div style={{ color: '#f97316', fontSize: 10, fontWeight: 800, letterSpacing: 1.5 }}>
              STREFA CHRONIONA
            </div>
            <h3 style={{ margin: '6px 0 8px' }}>🔒 Wpisz PIN Trenera</h3>
            <p className="muted" style={{ fontSize: 13, margin: '0 0 12px', lineHeight: 1.5 }}>
              Dostęp do panelu zarządzania, notatek trenera i punktacji kadry wymaga podania kodu PIN.
            </p>
            <input
              className="field"
              type="password"
              inputMode="numeric"
              autoFocus
              placeholder="Wpisz PIN..."
              value={pinAttemptInput}
              onChange={e => setPinAttemptInput(e.target.value)}
              onKeyDown={e => {
                if (e.key === 'Enter') verifyCoachPinAndExitSurvey()
              }}
            />
            {pinError && (
              <div style={{ color: '#fca5a5', fontSize: 12, marginTop: 8, fontWeight: 700 }}>
                {pinError}
              </div>
            )}
            <div style={{ display: 'flex', gap: 10, marginTop: 16 }}>
              <button
                type="button"
                className="primary"
                style={{ padding: '11px 14px', fontSize: 13 }}
                onClick={verifyCoachPinAndExitSurvey}
              >
                Odblokuj panel
              </button>
              <button
                type="button"
                className="secondary"
                onClick={() => setPinModalOpen(false)}
              >
                Anuluj
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="survey-container">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18, gap: 10, flexWrap: 'wrap' }}>
          <div>
            <div style={{ color: '#f97316', fontSize: 10, fontWeight: 800, letterSpacing: 2 }}>
              RUDZIK FOOTBALL • WIDOK ZAWODNIKA
            </div>
            <h1 style={{ fontSize: 22, margin: '6px 0 0' }}>Strefa Zawodnika</h1>
            <div style={{ fontSize: 11, color: cloudStatus === 'synced' ? '#86efac' : '#fdba74', marginTop: 4 }}>
              {cloudStatus === 'synced' && '☁️ Połączono z chmurą na żywo'}
              {cloudStatus === 'saving' && '⏳ Zapisywanie do chmury...'}
              {cloudStatus === 'loading' && '⏳ Wczytywanie danych...'}
              {cloudStatus === 'error' && `⚠️ Błąd chmury: ${cloudErrorMsg}`}
            </div>
          </div>
          <button className="secondary" onClick={requestCoachPanelAccess}>
            🔒 Panel Trenera
          </button>
        </div>

        {!activeAthleteObj ? (
          <div className="panel">
            <div style={{ fontSize: 11, color: '#f97316', fontWeight: 800, letterSpacing: 1.2 }}>
              LOGOWANIE DO STREFY ZAWODNIKA
            </div>
            <h2 style={{ margin: '6px 0 8px', fontSize: 20 }}>Wybierz swój pseudonim i wpisz PIN</h2>
            <p className="muted" style={{ fontSize: 13, lineHeight: 1.6, marginTop: 0 }}>
              Po wpisaniu swojego indywidualnego PIN-u od razu zobaczysz <strong>kalendarz drużyny</strong>, swoje <strong>statystyki sezonu</strong>, aktualną <strong>formę</strong>, konspekty treningów oraz rolę i zadania na mecz.
            </p>

            <label style={{ display: 'block', marginTop: 14 }}>
              <span className="muted" style={{ fontSize: 13 }}>1. Wybierz zawodnika z listy</span>
              <select
                className="field"
                value={portalLoginAthleteId}
                onChange={e => {
                  setPortalLoginAthleteId(e.target.value)
                  setPortalLoginError('')
                }}
              >
                <option value="">Wybierz z listy...</option>
                {positions.map(positionOption => {
                  const athletesAtPosition = activeAthletes.filter(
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
            </label>

            <label style={{ display: 'block', marginTop: 16 }}>
              <span className="muted" style={{ fontSize: 13 }}>2. Wpisz swój PIN</span>
              <input
                className="field"
                type="password"
                inputMode="numeric"
                maxLength={8}
                value={portalLoginPinInput}
                onChange={e => setPortalLoginPinInput(e.target.value)}
                onKeyDown={e => {
                  if (e.key === 'Enter') handlePortalLogin()
                }}
                placeholder="Wpisz swój kod PIN..."
              />
            </label>

            {portalLoginError && (
              <div style={{ color: '#fca5a5', fontSize: 12, marginTop: 10, fontWeight: 700 }}>
                {portalLoginError}
              </div>
            )}

            <div style={{ marginTop: 20 }}>
              <button className="primary" onClick={handlePortalLogin}>
                🔓 Wejdź do swojego panelu
              </button>
            </div>
          </div>
        ) : (
          <>
            <PlayerReturnToPlay store={returnToPlay} athleteId={activeAthleteObj.id} />
            <div className="panel" style={{ padding: '18px 20px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 }}>
                  <div>
                    <div style={{ fontSize: 11, color: '#f97316', fontWeight: 800, letterSpacing: 1 }}>
                      TWOJA SYLWETKA • RUDZIK FOOTBALL
                    </div>
                    <div style={{ display: 'flex', alignItems: 'baseline', flexWrap: 'wrap', gap: 8, marginTop: 3 }}>
                      <strong style={{ color: '#ffffff', fontSize: 20 }}>{activeAthleteObj.name}</strong>
                      <span className="muted" style={{ fontSize: 13 }}>{activeAthleteObj.position}</span>
                    </div>
                  </div>
                  <span style={{ padding: '5px 10px', borderRadius: 999, background: '#27211d', border: '1px solid #473125', color: '#fdba74', fontSize: 13, fontWeight: 800, whiteSpace: 'nowrap' }}>
                    #{getAthleteShirtNumber(activeAthleteObj)}
                  </span>
                </div>
                <button className="secondary" onClick={logoutFromPlayerPortal}>
                  Wyloguj / Zmień gracza
                </button>
              </div>

              <div
                aria-label="Edycja nazwy i numeru zawodnika"
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 170px), 1fr))',
                  gap: 10,
                  alignItems: 'end',
                  padding: 12,
                  marginTop: 14,
                  borderRadius: 10,
                  border: '1px solid #292a31',
                  background: '#111216'
                }}
              >
                <label>
                  <span className="small-label">Nazwa wyświetlana</span>
                  <input
                    className="field"
                    value={playerDisplayNameDraft}
                    maxLength={60}
                    onChange={event => setPlayerDisplayNameDraft(event.target.value)}
                    placeholder="Np. ksywka lub imię"
                  />
                </label>
                <label>
                  <span className="small-label">Numer na koszulce (0–99)</span>
                  <input
                    className="field"
                    type="number"
                    min="0"
                    max="99"
                    step="1"
                    value={playerShirtNumberDraft}
                    onChange={event => setPlayerShirtNumberDraft(event.target.value)}
                    placeholder="Np. 10"
                  />
                </label>
                <button type="button" className="primary" onClick={savePlayerAvatarProfile}>
                  Zapisz profil
                </button>
              </div>

              <section
                aria-label={`Sylwetka zawodnika ${activeAthleteObj.name}`}
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 280px), 1fr))',
                  gap: 16,
                  alignItems: 'center',
                  padding: 14,
                  marginTop: 14,
                  borderRadius: 12,
                  border: '1px solid #2e2521',
                  background: 'linear-gradient(135deg, #17120f, #0c0a09)'
                }}
              >
                <div style={{ minWidth: 0 }}>
                  <PlayerSilhouette
                    name={activeAthleteObj.name}
                    shirtNumber={getAthleteShirtNumber(activeAthleteObj)}
                    headGoals={avatarGoalTotals.head}
                    leftLegGoals={avatarGoalTotals.leftLeg}
                    rightLegGoals={avatarGoalTotals.rightLeg}
                    selectedBodyPart={selectedAvatarBodyPart}
                    onSelectBodyPart={bodyPart => setSelectedAvatarBodyPart(bodyPart)}
                  />
                  <div className="muted" style={{ textAlign: 'center', fontSize: 11, lineHeight: 1.5, marginTop: 6 }}>
                    Wybierz strefę sylwetki, aby otworzyć przypisane testy.
                  </div>
                </div>

                <div
                  className={selectedAvatarBodyPart ? 'slider-box' : ''}
                  style={{
                    minHeight: 120,
                    padding: selectedAvatarBodyPart ? 14 : 18,
                    borderRadius: 10,
                    border: '1px solid #292a31',
                    background: selectedAvatarBodyPart ? '#111216' : 'rgba(24, 24, 27, .55)'
                  }}
                >
                  {selectedAvatarBodyPart ? (
                    <>
                      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, alignItems: 'center' }}>
                        <strong style={{ color: '#fdba74', fontSize: 12 }}>
                          TESTY: {BODY_PART_LABELS[selectedAvatarBodyPart].toUpperCase()}
                        </strong>
                        <button
                          type="button"
                          className="secondary"
                          aria-label="Zamknij wyniki testów partii ciała"
                          onClick={() => setSelectedAvatarBodyPart(null)}
                          style={{ padding: '3px 8px' }}
                        >
                          ✕
                        </button>
                      </div>
                      {avatarBodyPartTestResults.length === 0 ? (
                        <div className="muted" style={{ fontSize: 12, marginTop: 8 }}>
                          Brak zapisanych wyników testów przypisanych do tej partii.
                        </div>
                      ) : (
                        <div style={{ display: 'grid', gap: 6, marginTop: 8 }}>
                          {avatarBodyPartTestResults.map(result => (
                            <div key={result.id} style={{ display: 'flex', justifyContent: 'space-between', gap: 8, fontSize: 12 }}>
                              <span>
                                <strong>{result.test.name}</strong>
                                <span className="muted"> · {result.category} · {result.date}</span>
                              </span>
                              <strong style={{ whiteSpace: 'nowrap', color: '#86efac' }}>
                                {result.value} {result.test.unit}
                              </strong>
                            </div>
                          ))}
                        </div>
                      )}
                    </>
                  ) : (
                    <div style={{ textAlign: 'center', paddingTop: 23 }}>
                      <div style={{ color: '#d4d4d8', fontWeight: 700, fontSize: 13 }}>Wyniki testów</div>
                      <div className="muted" style={{ fontSize: 12, marginTop: 6 }}>
                        Kliknij partię ciała, aby zobaczyć wyniki testów przypisane do tej strefy.
                      </div>
                    </div>
                  )}
                </div>
              </section>

              <section className="player-stats-section" aria-label="Twoje statystyki">
                <div className="player-section-label">TWOJE STATYSTYKI</div>
                <div className="kpi-grid-4 player-kpi-grid">
                <div className="kpi-card">
                  <div className="kpi-label">⏱️ Minuty w sezonie</div>
                  <div className="kpi-val" style={{ color: '#ffffff' }}>{loggedInMinutesCount}&apos;</div>
                  <div className="muted" style={{ fontSize: 11, marginTop: 2 }}>
                    {loggedInMatchesCount} {loggedInMatchesCount === 1 ? 'mecz' : 'meczów'}
                  </div>
                </div>
                <div className="kpi-card">
                  <div className="kpi-label">⚽ Bramki / Asysty</div>
                  <div className="kpi-val">
                    {loggedInGoalsCount} / {loggedInAssistsCount}
                  </div>
                  {(isPlayerDefenderOrGk || loggedInCleanSheetsCount > 0) && (
                    <div style={{ fontSize: 11, color: '#fdba74', marginTop: 2, fontWeight: 700 }}>
                      🧤 Czyste konta: {loggedInCleanSheetsCount}
                    </div>
                  )}
                </div>
                <div className="kpi-card">
                  <div className="kpi-label">📊 Frekwencja</div>
                  <div className="kpi-val" style={{ color: '#86efac' }}>
                    {attendancePercentage !== null ? `${attendancePercentage}%` : '—'}
                  </div>
                  {totalPlannedTrainings > 0 && (
                    <div className="muted" style={{ fontSize: 11, marginTop: 2 }}>
                      {totalAttendedTrainings}/{totalPlannedTrainings} treningów
                    </div>
                  )}
                </div>
                <div className="kpi-card">
                  <div className="kpi-label">⭐ Aktualna Forma</div>
                  <div
                    className="kpi-val"
                    style={{
                      fontSize: 16,
                      color: currentHeaderForm ? currentHeaderForm.color : '#a1a1aa'
                    }}
                  >
                    {currentHeaderForm
                      ? `${currentHeaderForm.emoji} ${currentHeaderForm.label}`
                      : '—'}
                  </div>
                </div>
                </div>
              </section>

              <section className="player-nav-section" aria-label="Wybierz sekcję">
                <div className="player-section-label">WYBIERZ SEKCJĘ</div>
                <div className="tiles-grid-menu player-nav-grid">
                <button
                  type="button"
                  className={`tile-btn ${playerPortalTab === 'calendar' ? 'active' : ''}`}
                  onClick={() => {
                    setPlayerPortalTab('calendar')
                  }}
                >
                  <div style={{ fontSize: 19 }}>📅</div>
                  <div style={{ fontWeight: 800, fontSize: 13, marginTop: 5 }}>Kalendarz drużyny</div>
                </button>

                <button
                  type="button"
                  className={`tile-btn ${playerPortalTab === 'match' ? 'active' : ''}`}
                  onClick={() => {
                    setPlayerPortalTab('match')
                    const mId = surveyMatchId || (playerEligibleMatches[0] ? String(playerEligibleMatches[0].id) : '')
                    setSurveyMatchId(mId)
                    syncPlayerDraftForMatch(activeAthleteObj.id, mId)
                  }}
                >
                  <div style={{ fontSize: 19 }}>⚽</div>
                  <div style={{ fontWeight: 800, fontSize: 13, marginTop: 5 }}>Mecze i założenia</div>
                </button>

                <button
                  type="button"
                  className={`tile-btn ${playerPortalTab === 'goals' ? 'active' : ''}`}
                  onClick={() => {
                    setPlayerPortalTab('goals')
                  }}
                >
                  <div style={{ fontSize: 19 }}>🎯</div>
                  <div style={{ fontWeight: 800, fontSize: 13, marginTop: 5 }}>Moje cele sezonowe</div>
                </button>

                <button
                  type="button"
                  className={`tile-btn ${playerPortalTab === 'trainingWeek' ? 'active' : ''}`}
                  onClick={() => {
                    setPlayerPortalTab('trainingWeek')
                  }}
                >
                  <div style={{ fontSize: 19 }}>🏃</div>
                  <div style={{ fontWeight: 800, fontSize: 13, marginTop: 5 }}>Treningi</div>
                </button>

                <button
                  type="button"
                  className={`tile-btn ${playerPortalTab === 'tests' ? 'active' : ''}`}
                  onClick={() => {
                    setPlayerPortalTab('tests')
                  }}
                >
                  <div style={{ fontSize: 19 }}>📋</div>
                  <div style={{ fontWeight: 800, fontSize: 13, marginTop: 5 }}>Testy i normy</div>
                </button>

                <button
                  type="button"
                  className={`tile-btn ${playerPortalTab === 'challenge' ? 'active' : ''}`}
                  onClick={() => {
                    setPlayerPortalTab('challenge')
                  }}
                >
                  <div style={{ fontSize: 19 }}>🔥</div>
                  <div style={{ fontWeight: 800, fontSize: 13, marginTop: 5 }}>Wyzwania ({activeChallenges.length})</div>
                </button>

                <button
                  type="button"
                  className={`tile-btn ${playerPortalTab === 'rating' ? 'active' : ''}`}
                  onClick={() => {
                    setPlayerPortalTab('rating')
                  }}
                >
                  <div style={{ fontSize: 19 }}>⭐</div>
                  <div style={{ fontWeight: 800, fontSize: 13, marginTop: 5 }}>Forma i uwagi</div>
                </button>
                </div>
              </section>
            </div>

            {playerPortalTab === 'calendar' && renderSharedMonthCalendar(false)}

            {playerPortalTab === 'trainingWeek' && (
              <div className="panel">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
                  <div>
                    <div style={{ fontSize: 11, color: '#f97316', fontWeight: 800, letterSpacing: 1 }}>
                      OBECNOŚĆ • WYNIKI GIER • KONSPEKT
                    </div>
                    <h2 style={{ margin: '4px 0', fontSize: 19 }}>
                      🏃 Treningi ({playerTrainWeekRange.weekStart} – {playerTrainWeekRange.weekEnd})
                    </h2>
                    <div className="muted" style={{ fontSize: 12 }}>
                      Potwierdź obecność. Konspekt i podsumowanie rozwiniesz w wybranym treningu.
                    </div>
                  </div>
                  <label style={{ display: 'block', minWidth: 190, maxWidth: 240 }}>
                    <span className="muted" style={{ fontSize: 12 }}>Wybierz dzień tygodnia</span>
                    <input
                      className="field"
                      type="date"
                      value={playerTrainWeekStart}
                      onChange={e => {
                        setPlayerTrainWeekStart(e.target.value)
                      }}
                    />
                  </label>
                </div>

                <section
                  style={{
                    marginTop: 16,
                    padding: 16,
                    borderRadius: 14,
                    background: 'linear-gradient(135deg, #21180c, #17120d 58%, #141211)',
                    border: '1px solid #73521c',
                    boxShadow: 'inset 0 1px 0 rgba(255, 255, 255, 0.04)'
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: 12,
                      flexWrap: 'wrap'
                    }}
                  >
                    <div>
                      <div
                        style={{
                          fontSize: 10,
                          color: '#fbbf24',
                          fontWeight: 900,
                          letterSpacing: 1.4
                        }}
                      >
                        ZWYCIĘSKI TEAM
                      </div>
                      <div style={{ marginTop: 3, fontSize: 17, fontWeight: 900, color: '#fff7ed' }}>
                        🏆 Zwycięskie składy
                      </div>
                      <div className="muted" style={{ fontSize: 11, marginTop: 2 }}>
                        Drużyny wyróżnione w wybranym tygodniu
                      </div>
                    </div>
                    <div
                      style={{
                        padding: '6px 9px',
                        borderRadius: 999,
                        background: 'rgba(251, 191, 36, 0.1)',
                        border: '1px solid rgba(251, 191, 36, 0.25)',
                        color: '#fde68a',
                        fontSize: 10,
                        fontWeight: 800
                      }}
                    >
                      {playerTrainWeekRange.weekStart} – {playerTrainWeekRange.weekEnd}
                    </div>
                  </div>

                  {winningTeamsForPlayer.length === 0 ? (
                    <div
                      style={{
                        marginTop: 12,
                        padding: '12px 14px',
                        borderRadius: 10,
                        background: 'rgba(12, 10, 9, 0.55)',
                        color: '#a1a1aa',
                        fontSize: 12
                      }}
                    >
                      W tym tygodniu nie zapisano jeszcze zwycięskiej drużyny.
                    </div>
                  ) : (
                    <div
                      style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(auto-fit, minmax(min(240px, 100%), 1fr))',
                        gap: 10,
                        marginTop: 12
                      }}
                    >
                      {winningTeamsForPlayer.map(({ session, winners }) => {
                        const loggedInPlayerWon = winners.some(
                          winner => winner.id === activeAthleteObj.id
                        )

                        return (
                          <div
                            key={session.id}
                            style={{
                              padding: 12,
                              borderRadius: 12,
                              background: 'rgba(12, 10, 9, 0.72)',
                              border: '1px solid rgba(251, 191, 36, 0.22)'
                            }}
                          >
                            <div
                              style={{
                                display: 'flex',
                                justifyContent: 'space-between',
                                alignItems: 'flex-start',
                                gap: 8
                              }}
                            >
                              <div>
                                <div style={{ fontSize: 13, fontWeight: 900, color: '#fff7ed' }}>
                                  {session.winningTeamLabel || 'Zwycięska drużyna'}
                                </div>
                                <div className="muted" style={{ fontSize: 11, marginTop: 3 }}>
                                  {session.title} · {session.date}
                                  {session.time ? `, ${session.time}` : ''}
                                </div>
                              </div>
                              {loggedInPlayerWon && (
                                <span
                                  style={{
                                    padding: '3px 7px',
                                    borderRadius: 999,
                                    background: 'rgba(251, 191, 36, 0.14)',
                                    color: '#fde68a',
                                    fontSize: 10,
                                    fontWeight: 800,
                                    whiteSpace: 'nowrap'
                                  }}
                                >
                                  ⭐ Twój skład
                                </span>
                              )}
                            </div>

                            {winners.length > 0 ? (
                              <div
                                style={{
                                  display: 'flex',
                                  flexWrap: 'wrap',
                                  gap: 6,
                                  marginTop: 10
                                }}
                              >
                                {winners.map(winner => (
                                  <span
                                    key={winner.id}
                                    style={{
                                      padding: '5px 8px',
                                      borderRadius: 8,
                                      background:
                                        winner.id === activeAthleteObj.id
                                          ? 'rgba(251, 191, 36, 0.16)'
                                          : 'rgba(255, 255, 255, 0.05)',
                                      border: `1px solid ${
                                          winner.id === activeAthleteObj.id
                                            ? 'rgba(251, 191, 36, 0.4)'
                                            : 'rgba(255, 255, 255, 0.07)'
                                        }`,
                                      color:
                                        winner.id === activeAthleteObj.id
                                          ? '#fde68a'
                                          : '#e4e4e7',
                                      fontSize: 11,
                                      fontWeight: winner.id === activeAthleteObj.id ? 800 : 600
                                    }}
                                  >
                                    {winner.id === activeAthleteObj.id && '⭐ '}
                                    {winner.name}
                                  </span>
                                ))}
                              </div>
                            ) : (
                              <div className="muted" style={{ fontSize: 11, marginTop: 9 }}>
                                Trener nie wskazał jeszcze zawodników zwycięskiej drużyny.
                              </div>
                            )}
                          </div>
                        )
                      })}
                    </div>
                  )}
                </section>

                <div className="slider-box" style={{ marginTop: 16 }}>
                  <div style={{ fontSize: 13, fontWeight: 800, color: '#ffffff', marginBottom: 8 }}>
                    📅 Jednostki treningowe w tym tygodniu ({weekTrainingsForPlayer.length}):
                  </div>

                  {weekTrainingsForPlayer.length === 0 ? (
                    <div className="muted" style={{ fontSize: 12 }}>
                      Trener nie zaplanował jeszcze żadnego treningu w tym zakresie dat.
                    </div>
                  ) : (
                    weekTrainingsForPlayer.map(session => {
                      const isCompleted = (session.status ?? 'completed') === 'completed'
                      const myRec = session.attendance?.find(a => a.athleteId === activeAthleteObj.id)
                      const isPresent = Boolean(myRec?.present)
                      const isLate = Boolean(myRec?.late)
                      const isWinner = Boolean(session.winningTeamEnabled && myRec?.winner)
                      const declaredNo = myRec?.playerDeclared === 'no' && !isPresent

                      const hasPlanContent = Boolean(
                        session.descriptivePlan ||
                          session.introPart ||
                          session.mainPart ||
                          session.closingPart ||
                          (session.images && session.images.length > 0)
                      )

                      const sessionDraft = playerSessionDrafts[session.id] ?? {
                        engagement: myRec?.playerSelfEngagement ?? 8,
                        note: myRec?.playerSelfNote ?? ''
                      }

                      return (
                        <div
                          key={session.id}
                          style={{
                            padding: '10px 0',
                            borderTop: '1px solid #26201d'
                          }}
                        >
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                            <div>
                              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                                <span style={{ fontSize: 11, color: '#a1a1aa' }}>
                                  {session.date}{session.time ? ` • ${session.time}` : ''}
                                </span>
                                {isCompleted ? (
                                  <span className="status-completed-pill">✓ Zakończony</span>
                                ) : (
                                  <span className="status-planned-pill">⏳ Zaplanowany</span>
                                )}
                                {isWinner && (
                                  <span className="crown-pill">👑 Wygrana drużyna!</span>
                                )}
                              </div>
                              <div style={{ fontWeight: 700, fontSize: 16, color: '#ffffff', marginTop: 5 }}>
                                {session.title}
                              </div>
                              <div style={{ marginTop: 4, display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
                                {isPresent ? (
                                  <span style={{ fontSize: 11, color: '#86efac', fontWeight: 700 }}>
                                    ✓ Zadeklarowany / Obecny
                                  </span>
                                ) : declaredNo ? (
                                  <span style={{ fontSize: 11, color: '#fca5a5', fontWeight: 700 }}>
                                    ✕ Zgłoszona nieobecność
                                  </span>
                                ) : (
                                  <span style={{ fontSize: 11, color: '#a1a1aa' }}>
                                    ⏳ Oczekuje na Twoje potwierdzenie obecności
                                  </span>
                                )}
                                {isLate && (
                                  <span className="late-pill">⏰ Odnotowano spóźnienie</span>
                                )}
                              </div>
                            </div>

                            <div style={{ display: 'flex', gap: 8 }}>
                              <button
                                type="button"
                                className={isPresent ? 'primary' : 'secondary'}
                                style={{ padding: '7px 12px', fontSize: 12, width: 'auto' }}
                                onClick={() => setPlayerTrainingSessionPresence(session.id, 'yes')}
                              >
                                ✓ Będę / Byłem
                              </button>
                              <button
                                type="button"
                                className="secondary"
                                style={{
                                  padding: '7px 12px',
                                  fontSize: 12,
                                  borderColor: declaredNo ? '#ef4444' : undefined,
                                  color: declaredNo ? '#fca5a5' : undefined
                                }}
                                onClick={() => setPlayerTrainingSessionPresence(session.id, 'no')}
                              >
                                ✕ Nieobecny
                              </button>
                            </div>
                          </div>

                          {hasPlanContent && (
                            <details
                              style={{
                                marginTop: 8,
                                padding: '8px 10px',
                                borderRadius: 10,
                                background: '#141211',
                                border: '1px solid #2e2521'
                              }}
                            >
                              <summary style={{ cursor: 'pointer', color: '#fdba74', fontSize: 12, fontWeight: 800 }}>
                                📋 Pokaż plan i konspekt treningu
                              </summary>
                            <div style={{ marginTop: 8, padding: '2px 0' }}>
                              <div style={{ fontSize: 11, fontWeight: 800, color: '#fdba74', letterSpacing: 0.6, marginBottom: 6 }}>
                                📋 PLAN I KONSPEKT TRENINGU OD TRENERA:
                              </div>

                              {session.descriptivePlan && (
                                <div style={{ fontSize: 13, color: '#f4f4f5', whiteSpace: 'pre-wrap', lineHeight: 1.6 }}>
                                  {session.descriptivePlan}
                                </div>
                              )}

                              {(session.introPart || session.mainPart || session.closingPart) && (
                                <div style={{ marginTop: session.descriptivePlan ? 10 : 0, display: 'grid', gap: 8 }}>
                                  {session.introPart && (
                                    <div style={{ fontSize: 12, color: '#e4e4e7', whiteSpace: 'pre-wrap' }}>
                                      <strong style={{ color: '#f97316' }}>1. Część wstępna:</strong> {session.introPart}
                                    </div>
                                  )}
                                  {session.mainPart && (
                                    <div style={{ fontSize: 12, color: '#e4e4e7', whiteSpace: 'pre-wrap' }}>
                                      <strong style={{ color: '#f97316' }}>2. Część główna:</strong> {session.mainPart}
                                    </div>
                                  )}
                                  {session.closingPart && (
                                    <div style={{ fontSize: 12, color: '#e4e4e7', whiteSpace: 'pre-wrap' }}>
                                      <strong style={{ color: '#f97316' }}>3. Część końcowa:</strong> {session.closingPart}
                                    </div>
                                  )}
                                </div>
                              )}

                              {session.images && session.images.length > 0 && (
                                <div style={{ marginTop: 10 }}>
                                  <div style={{ fontSize: 11, color: '#a1a1aa' }}>
                                    📷 Zdjęcie konspektu / tablicy (kliknij, aby powiększyć):
                                  </div>
                                  <div className="training-images-grid">
                                    {session.images.map((src, idx) => (
                                      <div className="training-thumb-wrap" key={idx}>
                                        <img
                                          src={src}
                                          alt={`Konspekt ${idx + 1}`}
                                          className="training-thumb"
                                          onClick={() => setPreviewImage(src)}
                                        />
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              )}
                            </div>
                            </details>
                          )}

                          {isCompleted ? (
                            <details style={{ marginTop: 8, borderTop: '1px solid #26201d' }}>
                              <summary style={{ cursor: 'pointer', color: '#fdba74', fontSize: 12, fontWeight: 800 }}>
                                📝 Twoje podsumowanie treningu • {sessionDraft.engagement}/10
                              </summary>
                            <div style={{
                              marginTop: 8,
                              padding: 14,
                              borderRadius: 10,
                              background: '#141211',
                              border: '1px solid #9a3412'
                            }}>
                              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                                <span style={{ fontSize: 12, fontWeight: 800, color: '#f97316' }}>
                                  📝 PODSUMOWANIE TRENINGU (Twoje zaangażowanie i odczucia):
                                </span>
                                <strong style={{ color: '#ffffff', fontSize: 16 }}>
                                  {sessionDraft.engagement} / 10
                                </strong>
                              </div>

                              <input
                                className="range-input"
                                type="range"
                                min="1"
                                max="10"
                                step="1"
                                value={sessionDraft.engagement}
                                onChange={e =>
                                  setPlayerSessionDrafts(prev => ({
                                    ...prev,
                                    [session.id]: {
                                      engagement: Number(e.target.value),
                                      note: sessionDraft.note
                                    }
                                  }))
                                }
                              />

                              <input
                                className="field"
                                style={{ marginTop: 8, padding: '9px 11px', fontSize: 12 }}
                                value={sessionDraft.note}
                                onChange={e =>
                                  setPlayerSessionDrafts(prev => ({
                                    ...prev,
                                    [session.id]: {
                                      engagement: sessionDraft.engagement,
                                      note: e.target.value
                                    }
                                  }))
                                }
                                placeholder="Twój komentarz po treningu..."
                              />

                              <div style={{ marginTop: 10 }}>
                                <button
                                  type="button"
                                  className="primary"
                                  style={{ padding: '8px 13px', fontSize: 12, width: 'auto' }}
                                  onClick={() => submitPlayerSessionFeedback(session.id)}
                                >
                                  ✓ Zapisz podsumowanie treningu
                                </button>
                              </div>
                            </div>
                            </details>
                          ) : (
                            <div style={{ marginTop: 8, fontSize: 11, color: '#71717a', fontStyle: 'italic' }}>
                              Podsumowanie treningu odblokuje się po zakończeniu zajęć przez trenera.
                            </div>
                          )}
                        </div>
                      )
                    })
                  )}
                </div>
              </div>
            )}

            {playerPortalTab === 'tests' && (
              <div className="panel">
                <div style={{ fontSize: 11, color: '#f97316', fontWeight: 800, letterSpacing: 1 }}>
                  TWOJE WYNIKI TESTÓW SPORTOWYCH I NORMY
                </div>
                <h2 style={{ margin: '6px 0 8px', fontSize: 19 }}>📋 Twoje wyniki, normy i miejsce w drużynie</h2>
                <div className="test-category-filters" role="group" aria-label="Filtr kategorii testów">
                  {(['all', 'speed', 'strength', 'asymmetry'] as TestCategoryFilter[]).map(category => {
                    const label = category === 'all' ? 'Wszystkie' : TEST_CATEGORY_LABELS[category]
                    const selected = playerTestCategoryFilter === category
                    return (
                      <button
                        key={category}
                        type="button"
                        className={selected ? 'primary' : 'secondary'}
                        aria-pressed={selected}
                        onClick={() => setPlayerTestCategoryFilter(category)}
                      >
                        {label}
                      </button>
                    )
                  })}
                </div>

                {visiblePlayerTestSummaries.length === 0 ? (
                  <div style={{ textAlign: 'center', padding: 20, color: '#a1a1aa' }}>
                    {playerTestSummaries.length === 0
                      ? 'Trener nie zapisał jeszcze żadnych Twoich wyników ani testów do samodzielnego wpisania.'
                      : 'Brak testów w wybranej kategorii.'}
                  </div>
                ) : (
                  visiblePlayerTestSummaries.map(item => {
                    const isEntryOpen = playerOpenTestEntryId === item.test.id

                    return (
                      <div className="slider-box" key={item.test.id}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10, flexWrap: 'wrap' }}>
                          <div>
                            <div style={{ fontSize: 11, color: '#a1a1aa' }}>
                              <span className="test-category-badge">{TEST_CATEGORY_LABELS[getSportTestCategory(item.test)]}</span>
                              {item.latestDate ? ` • Ostatni pomiar: ${item.latestDate}` : ' • Brak jeszcze Twojego pomiaru'}
                            </div>
                            <strong style={{ fontSize: 16, display: 'block', marginTop: 4 }}>{item.test.name}</strong>
                            {item.test.description && <p style={{ whiteSpace: 'pre-wrap' }}>{item.test.description}</p>}
                            {item.norm !== undefined && (
                              <div style={{ fontSize: 12, color: '#fdba74', marginTop: 4, fontWeight: 700 }}>
                                🎯 Wymagana norma: {formatNumber(item.norm)} {item.test.unit}
                              </div>
                            )}
                          </div>

                          <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                            {item.kind === 'single' && item.place !== null && (
                              <span className="place-pill">
                                🏆 {item.place}. miejsce na {item.totalParticipants}
                              </span>
                            )}

                            {item.test.allowPlayerEntry && (
                              <button
                                type="button"
                                className="secondary"
                                style={{ padding: '6px 11px', fontSize: 12, borderColor: '#f97316', color: '#fdba74' }}
                                onClick={() => {
                                  if (isEntryOpen) {
                                    setPlayerOpenTestEntryId(null)
                                  } else {
                                    setPlayerOpenTestEntryId(item.test.id)
                                    setPlayerTestDateInput(new Date().toLocaleDateString('en-CA'))
                                    setPlayerTestAttemptsInput('')
                                    setPlayerTestLeftInput('')
                                    setPlayerTestRightInput('')
                                  }
                                }}
                              >
                                {isEntryOpen ? 'Anuluj' : '+ Wpisz swój wynik'}
                              </button>
                            )}
                          </div>
                        </div>

                        {isEntryOpen && (
                          <div style={{
                            marginTop: 14,
                            padding: 14,
                            borderRadius: 10,
                            background: '#141211',
                            border: '1px solid #9a3412'
                          }}>
                            <label style={{ display: 'block' }}>
                              <span className="muted" style={{ fontSize: 12 }}>Data wykonania testu</span>
                              <input
                                className="field"
                                type="date"
                                value={playerTestDateInput}
                                onChange={e => setPlayerTestDateInput(e.target.value)}
                              />
                            </label>

                            {item.test.type === 'single' ? (
                              <label style={{ display: 'block', marginTop: 10 }}>
                                <span className="muted" style={{ fontSize: 12 }}>
                                  Twoje próby w ({item.test.unit})
                                </span>
                                <input
                                  className="field"
                                  value={playerTestAttemptsInput}
                                  onChange={e => setPlayerTestAttemptsInput(e.target.value)}
                                  placeholder="Np. 4.35, 4.28"
                                />
                              </label>
                            ) : (
                              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(160px, 100%), 1fr))', gap: 10, marginTop: 10 }}>
                                <label style={{ display: 'block' }}>
                                  <span className="muted" style={{ fontSize: 12 }}>Lewa noga ({item.test.unit})</span>
                                  <input
                                    className="field"
                                    value={playerTestLeftInput}
                                    onChange={e => setPlayerTestLeftInput(e.target.value)}
                                    placeholder="Np. 45, 47"
                                  />
                                </label>
                                <label style={{ display: 'block' }}>
                                  <span className="muted" style={{ fontSize: 12 }}>Prawa noga ({item.test.unit})</span>
                                  <input
                                    className="field"
                                    value={playerTestRightInput}
                                    onChange={e => setPlayerTestRightInput(e.target.value)}
                                    placeholder="Np. 48, 50"
                                  />
                                </label>
                              </div>
                            )}

                            <div style={{ marginTop: 12 }}>
                              <button
                                type="button"
                                className="primary"
                                style={{ padding: '10px 14px', fontSize: 13 }}
                                onClick={() => submitPlayerSelfTestMeasurement(item.test)}
                              >
                                ✓ Zapisz mój wynik testu
                              </button>
                            </div>
                          </div>
                        )}

                        {measurements
                          .filter(measurement => measurement.athleteId === loggedInAthleteId && measurement.testId === item.test.id)
                          .sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id)
                          .map(measurement => (
                            <PlayerTestComment
                              key={`${measurement.id}:${measurement.playerCommentUpdatedAt ?? ''}`}
                              measurement={measurement}
                              canSave={cloudStatus === 'synced'}
                              onSaved={() => ctx.pullFromCloud(true)}
                            />
                          ))}

                        <details className="test-result-details">
                          <summary className="test-result-summary">
                            <span className="test-result-summary-content">
                              <span className="test-result-summary-heading">Szczegóły wyniku</span>
                              <strong>{item.kind === 'single' ? 'Najlepszy wynik' : 'Asymetria'}</strong>
                            </span>
                            <strong className="test-result-summary-value">
                              {item.kind === 'single'
                                ? item.bestValue !== null
                                  ? `${formatNumber(item.bestValue)} ${item.test.unit}`
                                  : 'Brak wpisu'
                                : item.asymmetryBest !== null
                                  ? `${formatNumber(item.asymmetryBest)}%`
                                  : 'Brak wpisu'}
                            </strong>
                          </summary>
                          {item.kind === 'single' ? (
                            <div style={{ marginTop: 12 }}>
                              <div style={{ fontSize: 13, color: '#e4e4e7' }}>
                                Twój najlepszy wynik:{' '}
                                <strong style={{ fontSize: 18, color: '#f97316' }}>
                                  {item.bestValue !== null ? `${formatNumber(item.bestValue)} ${item.test.unit}` : '— (brak wpisu)'}
                                </strong>
                              </div>
                              {item.norm !== undefined && item.bestValue !== null &&
                                renderNormStatus(item.bestValue, item.norm, item.test)}
                            </div>
                          ) : (
                            <>
                              <div style={{ marginTop: 12, display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(150px, 100%), 1fr))', gap: 10 }}>
                                <div style={{ background: '#141211', padding: 10, borderRadius: 8, border: '1px solid #2e2521' }}>
                                  <div style={{ fontSize: 11, color: '#a1a1aa' }}>Lewa strona</div>
                                  <div style={{ fontSize: 16, fontWeight: 800, color: '#f97316', marginTop: 2 }}>
                                    {item.leftBest !== null ? `${formatNumber(item.leftBest)} ${item.test.unit}` : '—'}
                                  </div>
                                </div>
                                <div style={{ background: '#141211', padding: 10, borderRadius: 8, border: '1px solid #2e2521' }}>
                                  <div style={{ fontSize: 11, color: '#a1a1aa' }}>Prawa strona</div>
                                  <div style={{ fontSize: 16, fontWeight: 800, color: '#f97316', marginTop: 2 }}>
                                    {item.rightBest !== null ? `${formatNumber(item.rightBest)} ${item.test.unit}` : '—'}
                                  </div>
                                </div>
                                <div style={{ background: '#141211', padding: 10, borderRadius: 8, border: '1px solid #2e2521' }}>
                                  <div style={{ fontSize: 11, color: '#a1a1aa' }}>Asymetria</div>
                                  <div style={{ fontSize: 16, fontWeight: 800, color: item.asymmetryBest !== null ? getAsymmetryColor(item.asymmetryBest) : '#a1a1aa', marginTop: 2 }}>
                                    {item.asymmetryBest !== null ? `${formatNumber(item.asymmetryBest)}%` : '—'}
                                  </div>
                                </div>
                              </div>
                              {item.norm !== undefined && item.leftBest !== null && item.rightBest !== null && (() => {
                                const weakestSide =
                                  item.test.direction === 'higher'
                                    ? Math.min(item.leftBest, item.rightBest)
                                    : Math.max(item.leftBest, item.rightBest)
                                return renderNormStatus(weakestSide, item.norm, item.test)
                              })()}
                            </>
                          )}
                        </details>
                      </div>
                    )
                  })
                )}
              </div>
            )}

            {playerPortalTab === 'match' && (
              <div className="panel">
                {playerEligibleMatches.length === 0 ? (
                  <div style={{ textAlign: 'center', padding: 20, color: '#a1a1aa' }}>
                    Nie masz jeszcze przypisanego żadnego meczu.
                  </div>
                ) : (
                  <>
                    <label style={{ display: 'block' }}>
                      <span className="muted" style={{ fontSize: 13 }}>Wybierz mecz (tylko Twoje powołania / występy)</span>
                      <select
                        className="field"
                        value={activeSurveyMatch?.id ?? ''}
                        onChange={e => {
                          const nextId = e.target.value
                          setSurveyMatchId(nextId)
                          syncPlayerDraftForMatch(activeAthleteObj.id, nextId)
                        }}
                      >
                        {playerEligibleMatches.map(m => {
                          const isPlanned = (m.status ?? 'completed') === 'planned'
                          return (
                            <option key={m.id} value={m.id}>
                              {m.date} {m.time ? `(${m.time})` : ''} — {m.matchType === 'friendly' ? 'Sparing' : m.matchType === 'league' ? 'Liga' : 'Mecz'} vs {m.opponent}
                              {m.meetingTime ? ` • zbiórka ${m.meetingTime}` : ''}
                              {m.location ? ` • ${m.location}` : ''}
                              {isPlanned ? ' (⏳ Zaplanowany)' : ` (${m.result})`}
                            </option>
                          )
                        })}
                      </select>
                    </label>

                    {activeSurveyMatch && activeMatchPlayerStat && (() => {
                      const isPlannedMatch = (activeSurveyMatch.status ?? 'completed') === 'planned'
                      const matchPlayers = getSortedMatchPlayers(activeSurveyMatch, athletes)
                      const { slots: matchSlots, startersBySlot, bench } = getMatchLineup(activeSurveyMatch, athletes)
                      const activePlayerSlot = matchSlots.find(
                        slot => startersBySlot[slot.id]?.athlete.id === activeAthleteObj?.id
                      )
                      const mvpVoteCounts = getMatchMvpVoteCounts(activeSurveyMatch)
                      const mvpLeaders = getMatchMvpLeaders(matchPlayers, mvpVoteCounts)
                      const myMvpVoteRecord = activeSurveyMatch.mvpVotes?.find(
                        vote => vote.voterAthleteId === loggedInAthleteId
                      )
                      const myMvpVote = myMvpVoteRecord?.candidateAthleteId
                      const myMvpCanChange = !myMvpVoteRecord || (myMvpVoteRecord.changeCount ?? 0) < 1
                      const myMvpCandidate = matchPlayers.find(
                        player => player.athlete.id === myMvpVote
                      )?.athlete.name
                      const visibleTactical =
                        activeMatchPlayerStat.showTacticalToPlayer &&
                        Array.isArray(activeMatchPlayerStat.tacticalInstructions) &&
                        activeMatchPlayerStat.tacticalInstructions.length > 0
                          ? activeMatchPlayerStat.tacticalInstructions
                          : []

                      return (
                        <>
                            <div className="player-match-overview">
                            <div className="slider-box player-match-personal" style={{ marginTop: 14 }}>
                            {activeSurveyMatch.description && <p style={{ whiteSpace: 'pre-wrap' }}>{activeSurveyMatch.description}</p>}
                            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 8 }}>
                              {isPlannedMatch ? (
                                <span className="status-planned-pill">⏳ MECZ ZAPLANOWANY (PRZED ROZEGRANIEM)</span>
                              ) : (
                                <span className="status-completed-pill">✓ MECZ ROZEGRANY ({activeSurveyMatch.result})</span>
                              )}
                              {activeSurveyMatch.hideLineup ? null : activePlayerSlot ? (
                                <span className="place-pill">
                                  ⚽ Wyjściowa 11{activeMatchPlayerStat.pitchRoleLabel || activePlayerSlot.label ? ` • Pozycja: ${activeMatchPlayerStat.pitchRoleLabel ?? activePlayerSlot.label}` : ''}
                                </span>
                              ) : (
                                <span className="status-planned-pill">
                                  🪑 Ławka rezerwowych
                                </span>
                              )}
                            </div>

                            {!isPlannedMatch && (
                              <div style={{ fontSize: 12, color: '#fdba74', fontWeight: 700 }}>
                                Twoje statystyki w tym meczu:{' '}
                                {typeof activeMatchPlayerStat.minutes === 'number' && (
                                  <>
                                    ⏱️ Minuty: <strong style={{ color: '#ffffff' }}>{activeMatchPlayerStat.minutes}&apos;</strong> •{' '}
                                  </>
                                )}
                                ⚽ Bramki: <strong style={{ color: '#ffffff' }}>{activeMatchPlayerStat.goals}</strong> • 👟 Asysty: <strong style={{ color: '#ffffff' }}>{activeMatchPlayerStat.assists}</strong>
                                {activeMatchPlayerStat.cleanSheet && (
                                  <span style={{ color: '#fdba74', marginLeft: 8 }}>
                                    • 🧤 <strong>Czyste konto!</strong>
                                  </span>
                                )}
                              </div>
                            )}

                            {visibleTactical.length > 0 && (
                              <div className="tactical-box">
                                <div style={{ fontSize: 11, fontWeight: 800, color: '#f97316', letterSpacing: 0.6, marginBottom: 6 }}>
                                  🎯 TWOJE POLECENIA TAKTYCZNE OD TRENERA:
                                </div>
                                {visibleTactical.map(ins => (
                                  <div className="tactical-item" key={ins.id}>
                                    <span style={{ color: '#f4f4f5', lineHeight: 1.5 }}>{ins.text}</span>
                                    <span style={{ whiteSpace: 'nowrap', fontWeight: 800, fontSize: 12 }}>
                                      {ins.status === 'done' && (
                                        <span style={{ color: '#86efac' }}>➕ Zrealizowane</span>
                                      )}
                                      {ins.status === 'failed' && (
                                        <span style={{ color: '#fca5a5' }}>➖ Do poprawy</span>
                                      )}
                                      {ins.status === 'pending' && (
                                        <span style={{ color: '#a1a1aa' }}>⏳ Zadanie na mecz</span>
                                      )}
                                    </span>
                                  </div>
                                ))}
                              </div>
                            )}

                            {activeMatchPlayerStat.coachMatchPlayerNote && (
                              <div className="coach-feedback-box" style={{ marginTop: 10 }}>
                                <div style={{ fontSize: 11, fontWeight: 800, color: '#f97316', marginBottom: 4 }}>
                                  💬 KOMENTARZ TRENERA DO TEGO MECZU:
                                </div>
                                <div style={{ whiteSpace: 'pre-wrap' }}>{activeMatchPlayerStat.coachMatchPlayerNote}</div>
                              </div>
                            )}
                          </div>

                          {activeSurveyMatch.hideLineup ? (
                            <div className="player-match-lineup">Skład zostanie podany przed meczem.</div>
                          ) : <div className="player-match-lineup">
                            <strong style={{ fontSize: 14 }}>🟢 Skład meczowy{activeSurveyMatch.formation ? ` · ${activeSurveyMatch.formation}` : ''}</strong>
                            {!isPlannedMatch && (
                              <div className="muted" style={{ fontSize: 12, marginTop: 4 }}>
                                👑 Oddaj głos na MVP; po pierwszym głosie możesz zmienić wybór maksymalnie raz.
                              </div>
                            )}
                            <div className="pitch-board" style={{ marginTop: 10 }}>
                              <div className="pitch-box-top" />
                              <div className="pitch-half-line" />
                              <div className="pitch-center-circle" />
                              <div className="pitch-box-bottom" />
                              {matchSlots.map(slot => {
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
                                const voteCount = mvpVoteCounts[player.athlete.id] ?? 0
                                const isMyVote = myMvpVote === player.athlete.id

                                return (
                                  <button
                                    type="button"
                                    key={slot.id}
                                    className="pitch-node player-mvp-vote"
                                    disabled={isPlannedMatch || !myMvpCanChange}
                                    aria-pressed={isMyVote}
                                    aria-label={myMvpCanChange
                                      ? `Zagłosuj na MVP: ${player.athlete.name}, ${voteCount} głosów`
                                      : `Głos oddany, limit zmiany wykorzystany. ${player.athlete.name}, ${voteCount} głosów`}
                                    title={!myMvpCanChange ? 'Wykorzystano limit jednej zmiany głosu.' : undefined}
                                    style={{ left: `${slot.x}%`, top: `${slot.y}%` }}
                                    onClick={() => castMatchMvpVote(activeSurveyMatch.id, player.athlete.id)}
                                  >
                                    <div className={`pitch-player-card ${isMyVote ? 'selected-mvp' : ''}`}>
                                      <span className="pitch-player-number">#{getAthleteShirtNumber(player.athlete)}</span>
                                      <span className="pitch-player-name">{getShortPlayerName(player.athlete.name)}</span>
                                      <span className="pitch-player-role">{slot.label} · {player.athlete.position}</span>
                                      {!isPlannedMatch && <MatchStatsLine athlete={player.athlete} stat={player.stat} />}
                                      {!isPlannedMatch && (
                                        <MatchMvpBadge
                                          voteCount={voteCount}
                                          isLeader={voteCount > 0 && voteCount === mvpLeaders.maxVotes}
                                          isSelected={isMyVote}
                                        />
                                      )}
                                    </div>
                                  </button>
                                )
                              })}
                            </div>

                            <div className="player-match-bench">
                              <strong style={{ fontSize: 13 }}>🪑 Ławka rezerwowych ({bench.length})</strong>
                              {bench.length === 0 ? (
                                <div className="muted" style={{ fontSize: 12, marginTop: 8 }}>
                                  Brak rezerwowych przypisanych do tego meczu.
                                </div>
                              ) : (
                                <div className="player-match-bench-grid">
                                  {bench.map(({ athlete, stat }) => {
                                    const voteCount = mvpVoteCounts[athlete.id] ?? 0
                                    const isMyVote = myMvpVote === athlete.id
                                    return (
                                      <button
                                        type="button"
                                        className={`player-match-bench-card ${isMyVote ? 'selected-mvp' : ''}`}
                                        key={athlete.id}
                                        disabled={isPlannedMatch || !myMvpCanChange}
                                        aria-pressed={isMyVote}
                                        aria-label={myMvpCanChange
                                          ? `Zagłosuj na MVP: ${athlete.name}, ${voteCount} głosów`
                                          : `Głos oddany, limit zmiany wykorzystany. ${athlete.name}, ${voteCount} głosów`}
                                        title={!myMvpCanChange ? 'Wykorzystano limit jednej zmiany głosu.' : undefined}
                                        onClick={() => castMatchMvpVote(activeSurveyMatch.id, athlete.id)}
                                      >
                                        <div style={{ fontSize: 12, fontWeight: 800, color: '#ffffff' }}>
                                          #{getAthleteShirtNumber(athlete)} · {getShortPlayerName(athlete.name)}
                                        </div>
                                        <div style={{ fontSize: 10, color: '#a1a1aa', marginTop: 2 }}>{athlete.position}</div>
                                        {!isPlannedMatch && <MatchStatsLine athlete={athlete} stat={stat} />}
                                        {!isPlannedMatch && (
                                          <MatchMvpBadge
                                            voteCount={voteCount}
                                            isLeader={voteCount > 0 && voteCount === mvpLeaders.maxVotes}
                                            isSelected={isMyVote}
                                          />
                                        )}
                                      </button>
                                    )
                                  })}
                                </div>
                              )}
                            </div>
                          </div>}

                          {!activeSurveyMatch.hideLineup && (activeSurveyMatch.setPieces?.length ?? 0) > 0 && (
                            <SetPiecesBoard variants={activeSurveyMatch.setPieces ?? []}
                              starters={matchSlots.flatMap(slot => startersBySlot[slot.id]?.athlete ? [startersBySlot[slot.id].athlete] : [])} />
                          )}
                          {!isPlannedMatch && !activeSurveyMatch.hideLineup && (
                            <div className="coach-feedback-box player-match-mvp" style={{ marginTop: 14 }}>
                              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10, flexWrap: 'wrap' }}>
                                <div>
                                  <div style={{ fontSize: 11, color: '#f97316', fontWeight: 800, letterSpacing: 0.8 }}>
                                    🏆 GŁOSOWANIE NA MVP MECZU
                                  </div>
                                  <strong style={{ display: 'block', marginTop: 4 }}>Wybierz najlepszego zawodnika</strong>
                                  <div className="muted" style={{ fontSize: 12, marginTop: 3 }}>
                                    {myMvpCandidate
                                      ? myMvpCanChange
                                        ? `Twój głos: ${myMvpCandidate}. Możesz zmienić wybór jeszcze raz.`
                                        : `Twój głos: ${myMvpCandidate}. Wykorzystałeś jedyną zmianę.`
                                      : 'Oddaj jeden głos; po głosowaniu możesz zmienić wybór maksymalnie raz.'}
                                  </div>
                                </div>
                                {mvpLeaders.leaders.length > 0 && (
                                  <div style={{ color: '#86efac', fontSize: 12, fontWeight: 800 }}>
                                    {mvpLeaders.leaders.length > 1 ? 'REMIS LIDERÓW' : 'LIDER MVP'} · {mvpLeaders.maxVotes}{' '}
                                    {mvpLeaders.maxVotes === 1 ? 'głos' : 'głosy'}
                                    <div style={{ color: '#d4d4d8', fontWeight: 600, marginTop: 3 }}>
                                      {mvpLeaders.leaders.map(player => player.athlete.name).join(' • ')}
                                    </div>
                                  </div>
                                )}
                              </div>

                              <div className="muted" style={{ fontSize: 11, marginTop: 12 }}>
                                👑 Liczba przy koronie to głosy na zawodnika; zielone oznaczenie pokazuje Twój wybór.
                              </div>
                            </div>
                          )}
                          </div>

                          {isPlannedMatch ? (
                            <div className="slider-box" style={{ marginTop: 14, borderStyle: 'dashed' }}>
                              <div style={{ fontSize: 12, color: '#a1a1aa', lineHeight: 1.6 }}>
                                ⏳ Ankieta samooceny pomeczowej odblokuje się automatycznie po rozegraniu meczu i wpisaniu wyniku przez trenera.
                              </div>
                            </div>
                          ) : (
                            <>
                              <div className="slider-box">
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                  <strong style={{ fontSize: 14 }}>⚽ Twoja ocena GRY w meczu (1–10)</strong>
                                  <span style={{ fontSize: 20, fontWeight: 800, color: '#f97316' }}>
                                    {surveyGameRating} / 10
                                  </span>
                                </div>
                                <input
                                  className="range-input"
                                  type="range"
                                  min="1"
                                  max="10"
                                  step="1"
                                  value={surveyGameRating}
                                  onChange={e => setSurveyGameRating(Number(e.target.value))}
                                />
                              </div>

                              <div className="slider-box">
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                  <strong style={{ fontSize: 14 }}>🔥 Twoje ZAANGAŻOWANIE w meczu (1–10)</strong>
                                  <span style={{ fontSize: 20, fontWeight: 800, color: '#ffffff' }}>
                                    {surveyEngagement} / 10
                                  </span>
                                </div>
                                <input
                                  className="range-input"
                                  type="range"
                                  min="1"
                                  max="10"
                                  step="1"
                                  value={surveyEngagement}
                                  onChange={e => setSurveyEngagement(Number(e.target.value))}
                                />
                              </div>

                              <div className="slider-box">
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                  <strong style={{ fontSize: 14 }}>🔋 Odczuwane zmęczenie po meczu</strong>
                                  <span style={{ fontSize: 20, fontWeight: 800, color: '#fcd34d' }}>
                                    {surveyFatigue} / 10
                                  </span>
                                </div>
                                <input
                                  className="range-input"
                                  type="range"
                                  min="1"
                                  max="10"
                                  step="1"
                                  value={surveyFatigue}
                                  onChange={e => setSurveyFatigue(Number(e.target.value))}
                                />
                              </div>

                              <label style={{ display: 'block', marginTop: 16 }}>
                                <span className="muted" style={{ fontSize: 13 }}>
                                  Twoja krótka notatka po meczu (opcjonalnie)
                                </span>
                                <textarea
                                  className="field"
                                  rows={3}
                                  value={surveyPlayerNote}
                                  onChange={e => setSurveyPlayerNote(e.target.value)}
                                  placeholder="Np. Słabszy mecz piłkarsko, ale zostawiłem 100% w pressingu..."
                                />
                              </label>

                              <div style={{ marginTop: 20 }}>
                                <button className="primary" onClick={submitPlayerSurvey}>
                                  ✓ Wyślij moją samoocenę pomeczową
                                </button>
                              </div>
                            </>
                          )}
                        </>
                      )
                    })()}
                  </>
                )}
              </div>
            )}

            {playerPortalTab === 'goals' && (
              <section className="panel">
                <div style={{ color: '#f97316', fontSize: 10, fontWeight: 800, letterSpacing: 1 }}>
                  TWOJE CELE • TEN SEZON
                </div>
                <h2 style={{ margin: '6px 0 8px', fontSize: 19 }}>🎯 Ustal cele sezonowe</h2>
                <p className="muted" style={{ fontSize: 13, lineHeight: 1.6, marginTop: 0 }}>
                  Wpisz, co chcesz osiągnąć. Postęp będzie aktualizował się na podstawie statystyk z rozegranych meczów i będzie widoczny dla trenera.
                </p>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(220px, 100%), 1fr))', gap: 12 }}>
                  {SEASON_GOAL_METRICS.map(metric => {
                    const current = loggedInSeasonStats?.[metric.key] ?? 0
                    const rawTarget = seasonGoalDraft[metric.key].trim()
                    const numericTarget = Number(rawTarget)
                    const hasValidTarget =
                      rawTarget !== '' &&
                      Number.isSafeInteger(numericTarget) &&
                      numericTarget > 0
                    const remaining = hasValidTarget
                      ? Math.max(0, numericTarget - current)
                      : null
                    const percentage = hasValidTarget
                      ? Math.min(100, Math.round((current / numericTarget) * 100))
                      : 0

                    return (
                      <div key={metric.key} className="slider-box">
                        <label style={{ display: 'block' }}>
                          <span style={{ fontSize: 13, fontWeight: 800 }}>
                            {metric.icon} Cel: {metric.label.toLowerCase()}
                          </span>
                          <input
                            className="field"
                            type="number"
                            min="1"
                            step="1"
                            value={seasonGoalDraft[metric.key]}
                            onChange={event =>
                              setSeasonGoalDraft(currentDraft => ({
                                ...currentDraft,
                                [metric.key]: event.target.value
                              }))
                            }
                            placeholder="Np. 10"
                          />
                        </label>
                        <div className="small-label">Aktualnie: {current} {metric.noun}</div>
                        {remaining !== null && (
                          <>
                            <div
                              role="progressbar"
                              aria-label={`Postęp celu: ${metric.label}`}
                              aria-valuemin={0}
                              aria-valuemax={numericTarget}
                              aria-valuenow={Math.min(current, numericTarget)}
                              style={{ height: 7, background: '#2c2420', borderRadius: 999, marginTop: 9, overflow: 'hidden' }}
                            >
                              <div style={{
                                width: `${percentage}%`,
                                height: '100%',
                                background: remaining === 0 ? '#22c55e' : '#f97316',
                                borderRadius: 999
                              }} />
                            </div>
                            <div className="small-label" style={{ marginTop: 6, color: remaining === 0 ? '#86efac' : '#fdba74' }}>
                              {remaining === 0
                                ? 'Cel osiągnięty!'
                                : `Brakuje Ci ${remaining} ${metric.noun} do celu.`}
                            </div>
                          </>
                        )}
                      </div>
                    )
                  })}
                </div>

                <div className="muted" style={{ fontSize: 11, marginTop: 12 }}>
                  Możesz ustawić jeden lub kilka celów. Pozostaw wszystkie pola puste, aby usunąć swoje cele.
                </div>
                <button
                  type="button"
                  className="primary"
                  style={{ marginTop: 14 }}
                  onClick={savePlayerSeasonGoals}
                >
                  ✓ Zapisz cele sezonowe
                </button>
              </section>
            )}

            {playerPortalTab === 'challenge' && (
              <div className="panel">
                {challenges.length === 0 ? (
                  <div style={{ textAlign: 'center', padding: 20, color: '#a1a1aa' }}>
                    Trener nie opublikował jeszcze żadnego wyzwania.
                  </div>
                ) : (
                  <>
                    <label style={{ display: 'block' }}>
                      <span className="muted" style={{ fontSize: 13 }}>Wybierz wyzwanie</span>
                      <select
                        className="field"
                        value={playerChallengeId}
                        onChange={e => {
                          const val = e.target.value
                          setPlayerChallengeId(val)
                          setPlayerChallengePhoto(undefined)
                          const ch = challenges.find(item => item.id === Number(val))
                          const prev = ch?.entries.find(en => en.athleteId === activeAthleteObj.id)
                          setPlayerChallengeValue(prev?.value !== undefined ? String(prev.value) : '')
                          setPlayerChallengePhoto(prev?.proofImage)
                          setPlayerChallengeNote(prev?.note ?? '')
                        }}
                      >
                        <option value="">Wybierz wyzwanie...</option>
                        {challenges.map(ch => (
                          <option key={ch.id} value={ch.id}>
                            {ch.title} ({ch.startDate} – {ch.endDate})
                          </option>
                        ))}
                      </select>
                    </label>

                    {selectedPlayerChallenge && (
                      <>
                        <div className="slider-box" style={{ marginTop: 16 }}>
                          <div style={{ fontSize: 11, color: '#f97316', fontWeight: 800, letterSpacing: 1 }}>
                            ZADANIE OD TRENERA • {selectedPlayerChallenge.startDate} – {selectedPlayerChallenge.endDate}
                          </div>
                          <h3 style={{ margin: '6px 0' }}>{selectedPlayerChallenge.title}</h3>
                          {selectedPlayerChallenge.description && (
                            <div className="muted" style={{ fontSize: 13, lineHeight: 1.6 }}>
                              {selectedPlayerChallenge.description}
                            </div>
                          )}
                        </div>

                        {selectedPlayerChallenge.mode === 'metric' ? (
                          <label style={{ display: 'block', marginTop: 16 }}>
                            <span className="muted" style={{ fontSize: 13 }}>
                              Twój wynik ({selectedPlayerChallenge.unit})
                            </span>
                            <input
                              className="field"
                              type="number"
                              step="any"
                              min="0"
                              value={playerChallengeValue}
                              onChange={e => setPlayerChallengeValue(e.target.value)}
                              placeholder={`Wpisz wynik w: ${selectedPlayerChallenge.unit}`}
                            />
                          </label>
                        ) : (
                          <div className="slider-box" style={{ marginTop: 16 }}>
                            <label style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer' }}>
                              <input
                                type="checkbox"
                                checked={playerChallengeCompleted}
                                onChange={e => setPlayerChallengeCompleted(e.target.checked)}
                                style={{ width: 20, height: 20, accentColor: '#ea580c' }}
                              />
                              <strong style={{ fontSize: 14 }}>Potwierdzam wykonanie całego wyzwania!</strong>
                            </label>
                          </div>
                        )}

                        <div className="slider-box" style={{ marginTop: 16 }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
                            <div>
                              <strong style={{ fontSize: 13 }}>
                                📷 Zdjęcie potwierdzające {selectedPlayerChallenge.requirePhoto ? '(wymagane)' : '(opcjonalne)'}
                              </strong>
                            </div>
                            <label className="secondary" style={{ cursor: 'pointer', whiteSpace: 'nowrap' }}>
                              {playerChallengePhoto ? 'Zmień zdjęcie' : '+ Dodaj zdjęcie'}
                              <input
                                type="file"
                                accept="image/*"
                                onChange={handlePlayerChallengePhotoUpload}
                                style={{ display: 'none' }}
                              />
                            </label>
                          </div>

                          {playerChallengePhoto && (
                            <div style={{ marginTop: 12 }}>
                              <img
                                src={playerChallengePhoto}
                                alt="Potwierdzenie"
                                style={{ maxWidth: '100%', maxHeight: 220, borderRadius: 10, border: '1px solid #3f3531' }}
                              />
                            </div>
                          )}
                        </div>

                        <label style={{ display: 'block', marginTop: 16 }}>
                          <span className="muted" style={{ fontSize: 13 }}>Krótki komentarz (opcjonalnie)</span>
                          <input
                            className="field"
                            value={playerChallengeNote}
                            onChange={e => setPlayerChallengeNote(e.target.value)}
                            placeholder="Np. Zrobione rano przed pracą!"
                          />
                        </label>

                        <div style={{ marginTop: 20 }}>
                          <button className="primary" onClick={submitPlayerChallenge}>
                            🔥 Wyślij potwierdzenie wyzwania
                          </button>
                        </div>
                      </>
                    )}
                  </>
                )}
              </div>
            )}

            {playerPortalTab === 'rating' && (
              <div className="panel">
                <div style={{ fontSize: 11, color: '#f97316', fontWeight: 800, letterSpacing: 1 }}>
                  TWOJA FORMA, ZAANGAŻOWANIE I UWAGI OD TRENERA
                </div>
                <h2 style={{ margin: '6px 0 12px', fontSize: 19 }}>⭐ Twoja Forma i Komentarze Tygodniowe</h2>

                {/* Przeniesione z góry dla pełnego porządku */}
                <div className="kpi-grid-4" style={{ gridTemplateColumns: 'repeat(3, 1fr)', marginBottom: 12 }}>
                  <div className="kpi-card">
                    <div className="kpi-label">📅 Ubiegły tydzień</div>
                    <div className="kpi-val" style={{ fontSize: 15, color: lastWeekFormStatus ? lastWeekFormStatus.color : '#a1a1aa' }}>
                      {lastWeekFormStatus ? `${lastWeekFormStatus.emoji} ${lastWeekFormStatus.label}` : '—'}
                    </div>
                  </div>
                  <div className="kpi-card">
                    <div className="kpi-label">⭐ Forma ogólna</div>
                    <div className="kpi-val" style={{ fontSize: 15, color: overallFormStatus ? overallFormStatus.color : '#a1a1aa' }}>
                      {overallFormStatus ? `${overallFormStatus.emoji} ${overallFormStatus.label}` : '—'}
                    </div>
                  </div>
                  <div className="kpi-card">
                    <div className="kpi-label">📜 Poprzednia runda</div>
                    <div className="kpi-val" style={{ fontSize: 15, color: prevRoundStatus ? prevRoundStatus.color : '#a1a1aa' }}>
                      {prevRoundStatus ? `${prevRoundStatus.emoji} ${prevRoundStatus.label}` : '—'}
                    </div>
                  </div>
                </div>

                <div className="eng-compare-grid">
                  <div className="kpi-card">
                    <div className="kpi-label">🏆 Śr. zaangażowanie — MECZE</div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginTop: 8, gap: 8 }}>
                      <div>
                        <span className="muted" style={{ fontSize: 11 }}>Trener: </span>
                        <strong style={{ fontSize: 17, color: '#f97316' }}>
                          {avgMatchEngCoach !== null ? `${avgMatchEngCoach.toFixed(1)}` : '—'}
                        </strong>
                      </div>
                      <div>
                        <span className="muted" style={{ fontSize: 11 }}>Ja: </span>
                        <strong style={{ fontSize: 17, color: '#ffffff' }}>
                          {avgMatchEngSelf !== null ? `${avgMatchEngSelf.toFixed(1)}` : '—'}
                        </strong>
                      </div>
                    </div>
                  </div>

                  <div className="kpi-card">
                    <div className="kpi-label">🏃 Śr. zaangażowanie — TRENINGI</div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginTop: 8, gap: 8 }}>
                      <div>
                        <span className="muted" style={{ fontSize: 11 }}>Trener: </span>
                        <strong style={{ fontSize: 17, color: '#f97316' }}>
                          {avgTrainEngCoach !== null ? `${avgTrainEngCoach.toFixed(1)}` : '—'}
                        </strong>
                      </div>
                      <div>
                        <span className="muted" style={{ fontSize: 11 }}>Ja: </span>
                        <strong style={{ fontSize: 17, color: '#ffffff' }}>
                          {avgTrainEngSelf !== null ? `${avgTrainEngSelf.toFixed(1)}` : '—'}
                        </strong>
                      </div>
                    </div>
                  </div>
                </div>

                {loggedInAthleteHistory.length === 0 ? (
                  <div style={{ textAlign: 'center', padding: 20, color: '#a1a1aa' }}>
                    Trener nie zapisał jeszcze żadnego podsumowania tygodnia z Twoją formą.
                  </div>
                ) : (
                  loggedInAthleteHistory.map((item, idx) => {
                    const normScore = normalizeFormScore(item.entry.displayRating ?? item.entry.finalRating)
                    const statusInfo = getFormStatusInfo(normScore)
                    const winsCount = item.entry.trainingWinsCount ?? 0

                    return (
                      <div className="slider-box" key={item.weekId}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                          <div>
                            <div style={{ fontSize: 11, color: '#a1a1aa' }}>
                              {item.weekStart} – {item.weekEnd} {idx === 0 && '• OSTATNI TYDZIEŃ'}
                            </div>
                            <strong style={{ fontSize: 15 }}>{item.label}</strong>
                          </div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                            {winsCount > 0 && (
                              <span className="crown-pill">
                                👑 Wygrana treningu ({winsCount}×)
                              </span>
                            )}
                            <span
                              style={{
                                padding: '6px 14px',
                                borderRadius: 10,
                                background: statusInfo.bg,
                                border: `1px solid ${statusInfo.border}`,
                                color: statusInfo.color,
                                fontWeight: 800,
                                fontSize: 15
                              }}
                            >
                              {statusInfo.emoji} {statusInfo.label}
                            </span>
                          </div>
                        </div>

                        <div style={{ fontSize: 12, color: '#e4e4e7', marginTop: 10 }}>
                          Treningi: <strong>{item.entry.attendedSessions}/{item.entry.plannedSessions}</strong>
                          {(item.entry.lateCount ?? 0) > 0 && (
                            <span className="late-pill" style={{ marginLeft: 8 }}>
                              ⏰ Spóźnienia: {item.entry.lateCount}
                            </span>
                          )}
                        </div>

                        {item.entry.privateFeedback ? (
                          <div className="coach-feedback-box">
                            <div style={{ fontSize: 11, fontWeight: 800, color: '#f97316', marginBottom: 4 }}>
                              💬 KOMENTARZ TRENERA ZA TYDZIEŃ:
                            </div>
                            <div style={{ whiteSpace: 'pre-wrap' }}>{item.entry.privateFeedback}</div>
                          </div>
                        ) : (
                          <div style={{ fontSize: 12, color: '#71717a', marginTop: 10 }}>
                            Brak komentarza tekstowego od trenera za ten tydzień.
                          </div>
                        )}
                      </div>
                    )
                  })
                )}
              </div>
            )}
          </>
        )}
        <div style={{ textAlign: 'center', padding: '18px 0 4px' }}>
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
        </div>
      </div>
      {renderStatsConsentModal()}
      {renderToast()}
    </div>
  )
}
