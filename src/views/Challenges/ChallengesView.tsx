import type { AppController } from '@/hooks/useAppController'
import { getChallengeParticipation } from '@/utils/challengeParticipation'
import { positions } from '@/constants/positions'

export function ChallengesView({ ctx }: { ctx: AppController }) {
  const { activeAthletes, chDescription, chDirection, chEndDate, chMode, chRequirePhoto, chStartDate, chTitle, chUnit, challenges, coachChEntryAthleteId, coachChEntryValue, copyChallengeLink, createChallenge, deleteChallenge, displayAthletesByPosition, getChallengeRankingRows, openPlayerPortal, removeChallengeEntry, renderRankingTable, saveCoachChallengeEntry, setChDescription, setChDirection, setChEndDate, setChMode, setChRequirePhoto, setChStartDate, setChTitle, setChUnit, setCoachChEntryAthleteId, setCoachChEntryValue, setPreviewImage, toggleChallengeActive, toggleCompletionByCoach } = ctx

  return (
    <>
      <section className="panel">
        <h2>🔥 Utwórz nowe wyzwanie (tylko Trener)</h2>
        <div className="test-grid">
          <label>
            <span className="muted">Nazwa wyzwania</span>
            <input
              className="field"
              value={chTitle}
              onChange={e => setChTitle(e.target.value)}
              placeholder="Np. Wyzwanie przygotowawcze: Bieg na 5 km"
            />
          </label>

          <label>
            <span className="muted">Rodzaj wyzwania</span>
            <select
              className="field"
              value={chMode}
              onChange={e => setChMode(e.target.value as 'metric' | 'completion')}
            >
              <option value="metric">Ranking czasowy / wynikowy (np. czas biegu, dystans)</option>
              <option value="completion">Na zaliczenie (wykonane / niewykonane)</option>
            </select>
          </label>

          <label>
            <span className="muted">Data rozpoczęcia</span>
            <input
              className="field"
              type="date"
              value={chStartDate}
              onChange={e => setChStartDate(e.target.value)}
            />
          </label>

          <label>
            <span className="muted">Termin zakończenia</span>
            <input
              className="field"
              type="date"
              value={chEndDate}
              onChange={e => setChEndDate(e.target.value)}
            />
          </label>

          {chMode === 'metric' && (
            <>
              <label>
                <span className="muted">Jednostka pomiaru</span>
                <input
                  className="field"
                  value={chUnit}
                  onChange={e => setChUnit(e.target.value)}
                  placeholder="Np. min, sek, km"
                />
              </label>

              <label>
                <span className="muted">Kierunek rankingu</span>
                <select
                  className="field"
                  value={chDirection}
                  onChange={e => setChDirection(e.target.value as 'higher' | 'lower')}
                >
                  <option value="lower">Niższy wynik = 1. miejsce (np. czas biegu)</option>
                  <option value="higher">Wyższy wynik = 1. miejsce (np. km)</option>
                </select>
              </label>
            </>
          )}
        </div>

        <label style={{ display: 'block', marginTop: 16 }}>
          <span className="muted">Zasady / opis wyzwania (opcjonalnie)</span>
          <textarea
            className="field"
            rows={2}
            value={chDescription}
            onChange={e => setChDescription(e.target.value)}
            placeholder="Np. Przebiegnij 5 km i wrzuć zrzut ekranu z zegarka lub Stravy."
          />
        </label>

        <div style={{ marginTop: 16 }}>
          <label style={{ display: 'inline-flex', alignItems: 'center', gap: 10, cursor: 'pointer' }}>
            <input
              type="checkbox"
              checked={chRequirePhoto}
              onChange={e => setChRequirePhoto(e.target.checked)}
              style={{ width: 18, height: 18, accentColor: '#ea580c' }}
            />
            <span style={{ fontSize: 13 }}>
              📷 Wymagaj od zawodnika wrzucenia zdjęcia jako potwierdzenia
            </span>
          </label>
        </div>

        <div style={{ marginTop: 20 }}>
          <button className="primary" onClick={createChallenge}>
            + Opublikuj wyzwanie
          </button>
        </div>
      </section>

      {challenges.length === 0 ? (
        <section className="panel">
          <div className="empty-state">
            Nie utworzyłeś jeszcze żadnego wyzwania.
          </div>
        </section>
      ) : challenges.map(challenge => {
        const { completed: completedCount, total: totalAthletes } = getChallengeParticipation(activeAthletes, challenge.entries)
        const completionPct = totalAthletes > 0 ? Math.round((completedCount / totalAthletes) * 100) : 0
        const rankingRows = getChallengeRankingRows(challenge)

        return (
          <section className="panel" key={challenge.id}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, flexWrap: 'wrap' }}>
              <div style={{ flex: 1, minWidth: 250 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                  <span
                    style={{
                      padding: '3px 9px',
                      borderRadius: 6,
                      fontSize: 11,
                      fontWeight: 800,
                      background: challenge.active ? '#13362b' : '#221d1b',
                      color: challenge.active ? '#86efac' : '#a1a1aa'
                    }}
                  >
                    {challenge.active ? 'AKTYWNE' : 'ZAKOŃCZONE'}
                  </span>
                  <span className="small-label">{challenge.startDate} – {challenge.endDate}</span>
                  {challenge.requirePhoto && (
                    <span className="badge" style={{ marginTop: 0 }}>📷 Wymagane zdjęcie</span>
                  )}
                </div>

                <h2 style={{ margin: '8px 0 6px' }}>{challenge.title}</h2>
                {challenge.description && (
                  <p className="muted" style={{ fontSize: 13, margin: '0 0 12px', lineHeight: 1.6 }}>
                    {challenge.description}
                  </p>
                )}

                <div style={{ maxWidth: 420 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12 }}>
                    <span className="muted">Udział drużyny:</span>
                    <strong>{completedCount} / {totalAthletes} ({completionPct}%)</strong>
                  </div>
                  <div className="progress-track">
                    <div
                      className="progress-fill"
                      style={{ width: `${completionPct}%`, background: '#f97316' }}
                    />
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <button
                  className="primary"
                  style={{ padding: '9px 13px', fontSize: 12 }}
                  onClick={() => openPlayerPortal('challenge', challenge.id)}
                >
                  📱 Otwórz dla zawodnika
                </button>
                <button
                  className="secondary"
                  style={{ padding: '8px 13px', fontSize: 12 }}
                  onClick={() => copyChallengeLink(challenge.id)}
                >
                  🔗 Kopiuj link wyzwania
                </button>
                <button
                  className="secondary"
                  style={{ padding: '8px 13px', fontSize: 12 }}
                  onClick={() => toggleChallengeActive(challenge.id)}
                >
                  {challenge.active ? 'Zakończ wyzwanie' : 'Wznów wyzwanie'}
                </button>
                <button
                  className="danger"
                  style={{ padding: '8px 13px', fontSize: 12 }}
                  onClick={() => deleteChallenge(challenge.id)}
                >
                  Usuń
                </button>
              </div>
            </div>

            {challenge.mode === 'metric' && (
              <>
                {renderRankingTable(
                  `🏆 Ranking wyzwania (${challenge.direction === 'lower' ? 'niższy czas = lepiej' : 'wyższy wynik = lepiej'})`,
                  rankingRows,
                  challenge.unit ?? ''
                )}

                {activeAthletes.length > 0 && (
                  <div className="test-card" style={{ marginTop: 14 }}>
                    <div className="small-label" style={{ fontWeight: 700, marginBottom: 8 }}>
                      + Dodaj lub popraw wynik ręcznie (Trener):
                    </div>
                    <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
                      <select
                        className="field"
                        style={{ marginTop: 0, maxWidth: 240 }}
                        value={coachChEntryAthleteId[challenge.id] ?? ''}
                        onChange={e =>
                          setCoachChEntryAthleteId(prev => ({
                            ...prev,
                            [challenge.id]: e.target.value
                          }))
                        }
                      >
                        <option value="">Wybierz zawodnika...</option>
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
                      <input
                        className="field"
                        type="number"
                        step="any"
                        style={{ marginTop: 0, maxWidth: 160 }}
                        placeholder={`Wynik (${challenge.unit})`}
                        value={coachChEntryValue[challenge.id] ?? ''}
                        onChange={e =>
                          setCoachChEntryValue(prev => ({
                            ...prev,
                            [challenge.id]: e.target.value
                          }))
                        }
                      />
                      <button
                        type="button"
                        className="secondary"
                        onClick={() => saveCoachChallengeEntry(challenge)}
                      >
                        Zapisz wynik
                      </button>
                    </div>
                  </div>
                )}
              </>
            )}

            {challenge.mode === 'completion' && (
              <div className="test-card" style={{ marginTop: 16 }}>
                <h3 style={{ marginTop: 0, fontSize: 15 }}>Status wykonania w drużynie</h3>
                {activeAthletes.length === 0 ? (
                  <div className="empty-state">Dodaj zawodników w zakładce Zawodnicy.</div>
                ) : displayAthletesByPosition.map(athlete => {
                  const entry = challenge.entries.find(e => e.athleteId === athlete.id)
                  const done = Boolean(entry)

                  return (
                    <div className="athlete-row" key={athlete.id} style={{ padding: '12px 0' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
                        <input
                          type="checkbox"
                          checked={done}
                          onChange={() => toggleCompletionByCoach(challenge.id, athlete.id)}
                          style={{ width: 19, height: 19, cursor: 'pointer', accentColor: '#22c55e' }}
                        />
                        <div>
                          <div style={{ fontWeight: 700, color: done ? '#86efac' : '#e4e4e7' }}>
                            {athlete.name} {done && '✓'}
                          </div>
                          <div className="small-label">
                            {done ? `Zaliczono (${entry?.submittedAt})` : 'Oczekuje na wykonanie'}
                            {entry?.note && ` — „${entry.note}”`}
                          </div>
                        </div>
                      </div>

                      <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                        {entry?.proofImage && (
                          <button
                            type="button"
                            className="secondary"
                            style={{ padding: '6px 11px', fontSize: 12, color: '#fdba74' }}
                            onClick={() => setPreviewImage(entry.proofImage!)}
                          >
                            📷 Zobacz dowód
                          </button>
                        )}
                        {done && (
                          <button
                            type="button"
                            className="danger"
                            style={{ padding: '6px 10px', fontSize: 12 }}
                            onClick={() => removeChallengeEntry(challenge.id, athlete.id)}
                          >
                            Cofnij
                          </button>
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </section>
        )
      })}
    </>
  )
}
