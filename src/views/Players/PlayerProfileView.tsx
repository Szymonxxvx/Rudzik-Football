import type { AppController } from '@/hooks/useAppController'
import { RastResultView } from '@/views/SportTests/RastTest'
import { CoachReturnToPlay } from '@/views/ReturnToPlay/ReturnToPlay'
import { PlayerSilhouette } from '@/components/shared/PlayerSilhouette'
import { BODY_PART_LABELS } from '@/constants/bodyParts'
import { TEST_CATEGORY_LABELS } from '@/constants/tests'
import type { SportTestCategory, TestCategoryFilter } from '@/types/test'
import { getAthleteShirtNumber, getPlayerInitials } from '@/utils/athletes'
import { getFormStatusInfo, normalizeFormScore } from '@/utils/formScore'
import { formatNumber } from '@/utils/format'
import { getSportTestCategory } from '@/utils/sportTests'

export function PlayerProfileView({ ctx }: { ctx: AppController }) {
  const { athleteTestCategoryFilter, athletes, attemptsInput, completedMatchesOnly, editAthlete, getAsymmetryColor, getAsymmetryLabel, getAvatarBodyPartTestResults, getAvatarGoalTotals, getPreviousRoundFormForAthlete, getStatsConsentStatus, individualNorms, leftAttemptsInput, measurementCategoryFilter, measurementDate, measurementTestId, measurements, renderNormStatus, returnToPlay, rightAttemptsInput, saveMeasurement, selectedAthlete, selectedAthleteTestSummaries, selectedAvatarBodyPart, setAthleteTestCategoryFilter, setAttemptsInput, setIndividualNorm, setLeftAttemptsInput, setMeasurementCategoryFilter, setMeasurementDate, setMeasurementTestId, setRightAttemptsInput, setSelectedAthlete, setSelectedAvatarBodyPart, tests, visibleAthleteNormTests, visibleMeasurementTests, visibleSelectedAthleteTestSummaries, weeklyRatings } = ctx
  if (!selectedAthlete) return null

  return (
    <>
      <CoachReturnToPlay store={returnToPlay} athletes={athletes} selectedId={selectedAthlete.id} />
      <section className="panel">
        <div className="profile-heading">
          <div className="profile-avatar">{getPlayerInitials(selectedAthlete.name)}</div>
          <div>
            <h2 style={{ margin: '0 0 6px' }}>{selectedAthlete.name}</h2>
            <div className="muted" style={{ fontSize: 13 }}>
              {selectedAthlete.position} • Nr <strong>{getAthleteShirtNumber(selectedAthlete)}</strong> • <span style={{ color: '#f97316' }}>PIN gracza: <strong>{selectedAthlete.pin}</strong></span>
            </div>
            <div className="muted" style={{ fontSize: 11, marginTop: 5 }}>
              {getStatsConsentStatus(selectedAthlete)}
            </div>
          </div>
        </div>

        {(() => {
          const goalTotals = getAvatarGoalTotals(selectedAthlete.id)
          const bodyPartResults = selectedAvatarBodyPart
            ? getAvatarBodyPartTestResults(selectedAthlete.id, selectedAvatarBodyPart)
            : []
          return (
            <section
              aria-label={`Sylwetka zawodnika ${selectedAthlete.name}`}
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 240px), 1fr))',
                gap: 12,
                alignItems: 'center',
                padding: 12,
                marginTop: 16,
                border: '1px solid #2e2521',
                borderRadius: 12,
                background: '#0c0a09'
              }}
            >
              <PlayerSilhouette
                name={selectedAthlete.name}
                shirtNumber={getAthleteShirtNumber(selectedAthlete)}
                headGoals={goalTotals.head}
                leftLegGoals={goalTotals.leftLeg}
                rightLegGoals={goalTotals.rightLeg}
                selectedBodyPart={selectedAvatarBodyPart}
                onSelectBodyPart={bodyPart => setSelectedAvatarBodyPart(bodyPart)}
              />
              <div>
                <div style={{ color: '#fdba74', fontSize: 12, fontWeight: 800 }}>
                  AWATAR • #{getAthleteShirtNumber(selectedAthlete)}
                </div>
                <div className="muted" style={{ fontSize: 11, marginTop: 4 }}>
                  Kliknij wybraną partię ciała, aby przejrzeć przypisane testy.
                </div>
                {selectedAvatarBodyPart && (
                  <div className="slider-box" style={{ marginTop: 10, padding: 10 }}>
                    <strong style={{ color: '#fdba74', fontSize: 11 }}>
                      TESTY: {BODY_PART_LABELS[selectedAvatarBodyPart].toUpperCase()}
                    </strong>
                    {bodyPartResults.length === 0 ? (
                      <div className="muted" style={{ fontSize: 11, marginTop: 6 }}>
                        Brak zapisanych wyników testów przypisanych do tej partii.
                      </div>
                    ) : bodyPartResults.map(result => (
                      <div key={result.id} style={{ display: 'flex', justifyContent: 'space-between', gap: 8, marginTop: 6, fontSize: 11 }}>
                        <span>
                          {result.test.name}
                          <span className="muted"> · {result.category} · {result.date}</span>
                        </span>
                        <strong>{result.value} {result.test.unit}</strong>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </section>
          )
        })()}

        {(() => {
          const playerMatches = completedMatchesOnly.filter(m =>
            m.playerStats.some(
              ps =>
                ps.athleteId === selectedAthlete.id &&
                ((ps.minutes ?? 0) > 0 || ps.goals > 0 || ps.assists > 0 || ps.cleanSheet || ps.role === 'starter')
            )
          )
          const minutes = playerMatches.reduce((sum, m) => {
            const stat = m.playerStats.find(ps => ps.athleteId === selectedAthlete.id)
            return sum + (stat?.minutes ?? 0)
          }, 0)
          const goals = playerMatches.reduce((sum, m) => {
            const stat = m.playerStats.find(ps => ps.athleteId === selectedAthlete.id)
            return sum + (stat?.goals ?? 0)
          }, 0)
          const assists = playerMatches.reduce((sum, m) => {
            const stat = m.playerStats.find(ps => ps.athleteId === selectedAthlete.id)
            return sum + (stat?.assists ?? 0)
          }, 0)
          const cleanSheets = playerMatches.reduce((sum, m) => {
            const stat = m.playerStats.find(ps => ps.athleteId === selectedAthlete.id)
            return sum + (stat?.cleanSheet ? 1 : 0)
          }, 0)

          const playerWeeklyRatings = weeklyRatings
            .map(w => {
              const en = w.entries.find(e => e.athleteId === selectedAthlete.id)
              if (!en) return null
              return normalizeFormScore(en.displayRating ?? en.finalRating)
            })
            .filter((v): v is number => typeof v === 'number')

          const avgSeasonForm =
            playerWeeklyRatings.length > 0
              ? Math.round(playerWeeklyRatings.reduce((a, b) => a + b, 0) / playerWeeklyRatings.length)
              : null

          const prevRound = getPreviousRoundFormForAthlete(selectedAthlete)

          return (
            <div className="test-grid" style={{ marginTop: 18, marginBottom: 18 }}>
              <div className="result-box" style={{ marginTop: 0 }}>
                <div className="small-label">Minuty / Mecze</div>
                <div className="result-value" style={{ color: '#ffffff' }}>
                  {minutes}&apos; ({playerMatches.length} m.)
                </div>
              </div>
              <div className="result-box" style={{ marginTop: 0 }}>
                <div className="small-label">Bramki / Asysty / Cz. konta</div>
                <div className="result-value">{goals} / {assists} / {cleanSheets}</div>
              </div>
              <div className="result-box" style={{ marginTop: 0 }}>
                <div className="small-label">Forma Ogólna</div>
                <div className="result-value" style={{ color: '#86efac' }}>
                  {avgSeasonForm !== null
                    ? `${avgSeasonForm} pkt (${getFormStatusInfo(avgSeasonForm).label})`
                    : '—'}
                </div>
              </div>
              <div className="result-box" style={{ marginTop: 0 }}>
                <div className="small-label">📜 Forma z poprzedniej rundy</div>
                <div className="result-value" style={{ color: '#fcd34d' }}>
                  {prevRound.score !== null
                    ? `${prevRound.score} pkt (${getFormStatusInfo(prevRound.score).label})`
                    : '—'}
                </div>
              </div>
            </div>
          )
        })()}

        <button className="secondary" onClick={() => editAthlete(selectedAthlete)}>Edytuj profil</button>
        <button className="secondary" style={{ marginLeft: 10 }} onClick={() => setSelectedAthlete(null)}>Wróć do listy</button>
      </section>

      <details className="panel test-panel-details">
        <summary className="test-panel-summary">
          <h2>Dodaj wynik testu</h2>
          <span>Rozwiń formularz</span>
        </summary>
        {tests.length === 0 ? (
          <div className="empty-state">Najpierw utwórz test w module Testy sportowe.</div>
        ) : (
          <>
            <div className="test-grid">
              <label>
                <span className="muted">Kategoria testu</span>
                <select
                  className="field"
                  value={measurementCategoryFilter}
                  onChange={e => {
                    setMeasurementCategoryFilter(e.target.value as TestCategoryFilter)
                    setMeasurementTestId('')
                    setAttemptsInput('')
                    setLeftAttemptsInput('')
                    setRightAttemptsInput('')
                  }}
                >
                  <option value="all">Wszystkie kategorie</option>
                  {(['speed', 'strength', 'asymmetry'] as SportTestCategory[]).map(category => (
                    <option key={category} value={category}>{TEST_CATEGORY_LABELS[category]}</option>
                  ))}
                </select>
              </label>
              <label>
                <span className="muted">Wybierz test</span>
                <select className="field" value={measurementTestId} onChange={e => {
                  setMeasurementTestId(e.target.value)
                  setAttemptsInput('')
                  setLeftAttemptsInput('')
                  setRightAttemptsInput('')
                }}>
                  <option value="">Wybierz test...</option>
                  {visibleMeasurementTests.map(test => (
                    <option key={test.id} value={test.id}>
                      {TEST_CATEGORY_LABELS[getSportTestCategory(test)]} — {test.name}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                <span className="muted">Data pomiaru</span>
                <input className="field" type="date" value={measurementDate} onChange={e => setMeasurementDate(e.target.value)} />
              </label>
            </div>

            {(() => {
              const selectedTest = tests.find(t => t.id === Number(measurementTestId))
              if (!selectedTest) return null

              return selectedTest.type === 'single' ? (
                <div style={{ marginTop: 17 }}>
                  <label>
                    <span className="muted">Wyniki prób ({selectedTest.unit})</span>
                    <input className="field" value={attemptsInput} onChange={e => setAttemptsInput(e.target.value)} placeholder="Wpisz próby oddzielone przecinkami" />
                  </label>
                </div>
              ) : (
                <div className="test-grid" style={{ marginTop: 17 }}>
                  <label>
                    <span className="muted">Próby lewej strony ({selectedTest.unit})</span>
                    <input className="field" value={leftAttemptsInput} onChange={e => setLeftAttemptsInput(e.target.value)} placeholder="Wpisz próby lewej strony" />
                  </label>
                  <label>
                    <span className="muted">Próby prawej strony ({selectedTest.unit})</span>
                    <input className="field" value={rightAttemptsInput} onChange={e => setRightAttemptsInput(e.target.value)} placeholder="Wpisz próby prawej strony" />
                  </label>
                </div>
              )
            })()}

            <div style={{ marginTop: 20 }}>
              <button className="primary" onClick={saveMeasurement}>+ Zapisz pomiar</button>
            </div>
          </>
        )}
      </details>

      <section className="panel">
        <h2>Historia testów i progres</h2>
        <div className="test-category-filters" role="group" aria-label="Filtr historii testów zawodnika">
          {(['all', 'speed', 'strength', 'asymmetry'] as TestCategoryFilter[]).map(category => {
            const count = category === 'all'
              ? selectedAthleteTestSummaries.length
              : selectedAthleteTestSummaries.filter(
                item => getSportTestCategory(item.test) === category
              ).length
            const label = category === 'all' ? 'Wszystkie' : TEST_CATEGORY_LABELS[category]
            const selected = athleteTestCategoryFilter === category
            return (
              <button
                key={category}
                type="button"
                className={`test-category-filter ${selected ? 'selected' : ''}`}
                aria-pressed={selected}
                onClick={() => setAthleteTestCategoryFilter(category)}
              >
                <strong>{label}</strong>
                <span>{count} {count === 1 ? 'wynik' : 'wyników'}</span>
              </button>
            )
          })}
        </div>
        {selectedAthleteTestSummaries.length === 0 ? (
          <div className="empty-state">Nie zapisano jeszcze wyników.</div>
        ) : visibleSelectedAthleteTestSummaries.length === 0 ? (
          <div className="empty-state">Brak wyników w wybranej kategorii.</div>
        ) : visibleSelectedAthleteTestSummaries.map(({ test, measurement: current, analysis: currentAnalysis }) => {
          if (test.template === 'rast') {
            return (
              <details className="test-history-row" key={test.id}>
                <summary>
                  <div className="test-history-heading">
                    <span className="test-category-badge">Fizyczne / Szybkościowe</span>
                    <strong>{test.name}</strong>
                    <span>{current.date}</span>
                  </div>
                  <strong className="test-history-preview">{formatNumber(current.attempts[0])} s</strong>
                </summary>
                <div className="test-history-details">
                  {measurements.filter(item => item.athleteId === selectedAthlete.id && item.testId === test.id && item.rast)
                    .sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id)
                    .map(item => item.rast && (
                      <details className="result-box" key={item.id}>
                        <summary style={{ cursor: 'pointer', fontWeight: 700 }}>{item.date} • Suma {formatNumber(item.rast.totalTime)} s</summary>
                        {item.playerComment && <p style={{ whiteSpace: 'pre-wrap' }}>Odpowiedź zawodnika: {item.playerComment}</p>}
                        <RastResultView result={item.rast} />
                      </details>
                    ))}
                </div>
              </details>
            )
          }
          const normKey = `${selectedAthlete.id}-${test.id}`
          const norm = individualNorms[normKey] ?? test.teamNorm

          return (
            <details className="test-history-row" key={test.id}>
              <summary>
                <div className="test-history-heading">
                  <span className="test-category-badge">{TEST_CATEGORY_LABELS[getSportTestCategory(test)]}</span>
                  <strong>{test.name}</strong>
                  <span>{current.date}</span>
                  {current.enteredByPlayer && <span className="test-history-player-entry">Wpis zawodnika</span>}
                </div>
                <strong className="test-history-preview">
                  {test.type === 'single'
                    ? `${currentAnalysis.best === null ? '—' : formatNumber(currentAnalysis.best)} ${test.unit}`
                    : `${currentAnalysis.left === null ? '—' : formatNumber(currentAnalysis.left)} / ${currentAnalysis.right === null ? '—' : formatNumber(currentAnalysis.right)} ${test.unit}`}
                </strong>
              </summary>
              <div className="test-history-details">
                {test.description && <p style={{ whiteSpace: 'pre-wrap' }}>{test.description}</p>}
                {measurements.filter(item => item.athleteId === selectedAthlete.id && item.testId === test.id && item.playerComment)
                  .map(item => (
                    <p key={item.id} style={{ whiteSpace: 'pre-wrap' }}>
                      Odpowiedź zawodnika ({item.date}): {item.playerComment}
                    </p>
                  ))}
                {test.type === 'single' ? (
                  <>
                    <div className="result-box">
                      <div className="small-label">Najlepsza próba ({current.date})</div>
                      <div className="result-value">{currentAnalysis.best} {test.unit}</div>
                    </div>
                    {norm !== undefined && currentAnalysis.best !== null && renderNormStatus(currentAnalysis.best, norm, test)}
                  </>
                ) : (
                  <>
                    <div className="result-box">
                      <div className="small-label">Lewa / Prawa ({current.date})</div>
                      <div className="result-value">
                        {currentAnalysis.left} / {currentAnalysis.right} {test.unit}
                      </div>
                      <div style={{ marginTop: 8, color: getAsymmetryColor(currentAnalysis.asymmetry ?? 0), fontWeight: 700 }}>
                        Asymetria: {formatNumber(currentAnalysis.asymmetry ?? 0)}% ({getAsymmetryLabel(currentAnalysis.asymmetry ?? 0)})
                      </div>
                    </div>
                    {norm !== undefined && currentAnalysis.left !== null && currentAnalysis.right !== null && (() => {
                      const weakestSide =
                        test.direction === 'higher'
                          ? Math.min(currentAnalysis.left, currentAnalysis.right)
                          : Math.max(currentAnalysis.left, currentAnalysis.right)
                      return renderNormStatus(weakestSide, norm, test)
                    })()}
                  </>
                )}
              </div>
            </details>
          )
        })}
      </section>

      <details className="panel test-panel-details">
        <summary className="test-panel-summary">
          <h2>Normy zawodnika</h2>
          <span>{visibleAthleteNormTests.length} testów · pokaż / ukryj</span>
        </summary>
        {tests.length === 0 ? (
          <div className="empty-state">Nie ma jeszcze utworzonych testów.</div>
        ) : visibleAthleteNormTests.map(test => {
          const key = `${selectedAthlete.id}-${test.id}`
          const individual = individualNorms[key]

          return (
            <div className="test-card" key={test.id}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <h3 style={{ marginTop: 0, marginBottom: 0 }}>{test.name}</h3>
                <span className="test-category-badge">{TEST_CATEGORY_LABELS[getSportTestCategory(test)]}</span>
              </div>
              <label style={{ display: 'block', marginTop: 13 }}>
                <span className="muted">Norma indywidualna ({test.unit})</span>
                <input
                  className="field"
                  type="number"
                  min="0"
                  step="any"
                  value={individual === undefined ? '' : individual}
                  onChange={e => setIndividualNorm(selectedAthlete.id, test.id, e.target.value)}
                  placeholder="Pozostaw puste, aby używać normy drużynowej"
                />
              </label>
            </div>
          )
        })}
      </details>
    </>
  )
}
