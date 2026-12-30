import type { AppController } from '@/hooks/useAppController'
import type { Athlete } from '@/types/athlete'
import { getTrainingRatingStyle } from '@/utils/formScore'

export function TrainingsView({ ctx }: { ctx: AppController }) {
  const { athletePositionFilter, athletes, avgTrainingRating, batchTrainingsCount, batchWeekMonday, deleteTrainingNote, displayAthletesByPosition, editingTrainingId, generateBatchWeekTrainings, handleTrainingImagesUpload, ratedTrainings, removeDraftTrainingImage, resetTrainingForm, saveTrainingNote, setAllTrainingAthletesEngagement, setAllTrainingAthletesPresent, setBatchTrainingsCount, setBatchWeekMonday, setPreviewImage, setTrainingAthleteEngagement, setTrainingClosing, setTrainingCoachTab, setTrainingComment, setTrainingDate, setTrainingDescriptive, setTrainingIntro, setTrainingMain, setTrainingRating, setTrainingStatus, setTrainingTime, setTrainingTitle, setTrainingWinningEnabled, setTrainingWinningLabel, startEditTrainingNote, toggleTrainingAthleteLate, toggleTrainingAthletePresent, toggleTrainingAthleteWinner, trainingClosing, trainingCoachTab, trainingComment, trainingDate, trainingDescriptive, trainingDraftAttendance, trainingImages, trainingIntro, trainingMain, trainingNotes, trainingRating, trainingStatus, trainingTime, trainingTitle, trainingWinningEnabled, trainingWinningLabel, updateTrainingInlineField } = ctx

  return (
    <>
      <div className="panel" style={{ padding: '10px 14px', marginBottom: 14 }}>
        <span className="small-label">
          {trainingNotes.length} treningów · {ratedTrainings.length} zakończonych · średnia ocena {avgTrainingRating !== null ? `${avgTrainingRating.toFixed(1)}/10` : '—'}
        </span>
      </div>

      <div className="subtabs-bar">
        <button
          type="button"
          className={`subtab-btn ${trainingCoachTab === 'list' ? 'active' : ''}`}
          onClick={() => setTrainingCoachTab('list')}
        >
          📋 Lista treningów ({trainingNotes.length})
        </button>
        <button
          type="button"
          className={`subtab-btn ${trainingCoachTab === 'manage' ? 'active' : ''}`}
          onClick={() => setTrainingCoachTab('manage')}
        >
          {editingTrainingId !== null ? '✏️ Edytuj trening' : '＋ Dodaj trening'}
        </button>
      </div>

      {trainingCoachTab === 'manage' && (
        <>
      <section className="panel">
        <h2>⚡ Zaplanuj tydzień treningowy (Generator jednostek)</h2>
        <div className="test-grid">
          <label>
            <span className="muted">Tydzień od (Poniedziałek)</span>
            <input
              className="field"
              type="date"
              value={batchWeekMonday}
              onChange={e => setBatchWeekMonday(e.target.value)}
            />
          </label>
          <label>
            <span className="muted">Liczba treningów w tym tygodniu</span>
            <input
              className="field"
              type="number"
              min="1"
              max="10"
              value={batchTrainingsCount}
              onChange={e =>
                setBatchTrainingsCount(Math.max(1, Math.min(10, Math.floor(Number(e.target.value) || 1))))
              }
            />
          </label>
        </div>

        <div style={{ marginTop: 18 }}>
          <button type="button" className="primary" onClick={generateBatchWeekTrainings}>
            ⚡ Wygeneruj {batchTrainingsCount} {batchTrainingsCount === 1 ? 'jednostkę' : batchTrainingsCount < 5 ? 'jednostki' : 'jednostek'} w tym tygodniu
          </button>
        </div>
      </section>

      <section className="panel">
        <h2>
          {editingTrainingId !== null
            ? trainingStatus === 'completed'
              ? '✓ Podsumowanie i ocena po treningu'
              : '✏️ Edytuj zaplanowany trening / dodaj konspekt'
            : '📝 Dodaj jednostkę treningową i konspekt dla graczy'}
        </h2>

        <div className="test-grid">
          <label>
            <span className="muted">Data treningu</span>
            <input
              className="field"
              type="date"
              value={trainingDate}
              onChange={e => setTrainingDate(e.target.value)}
            />
          </label>
          <label>
            <span className="muted">Godzina (do kalendarza)</span>
            <input
              className="field"
              type="time"
              value={trainingTime}
              onChange={e => setTrainingTime(e.target.value)}
            />
          </label>
          <label>
            <span className="muted">Nazwa / Temat treningu</span>
            <input
              className="field"
              value={trainingTitle}
              onChange={e => setTrainingTitle(e.target.value)}
              placeholder="Np. Faza przejściowa A→O + finalizacja"
            />
          </label>
          <label>
            <span className="muted">Etap jednostki treningowej</span>
            <select
              className="field"
              value={trainingStatus}
              onChange={e => setTrainingStatus(e.target.value as 'planned' | 'completed')}
            >
              <option value="planned">⏳ Zaplanowany (przed treningiem — bez oceny)</option>
              <option value="completed">✓ Zakończony (po treningu — z oceną i wygranymi 👑)</option>
            </select>
          </label>
        </div>

        {trainingStatus === 'completed' && (
          <div className="winning-team-banner" style={{ marginTop: 18 }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={trainingWinningEnabled}
                onChange={e => setTrainingWinningEnabled(e.target.checked)}
                style={{ width: 19, height: 19, accentColor: '#f59e0b' }}
              />
              <strong style={{ fontSize: 14, color: '#fde68a' }}>
                🏆 Dodaj wygraną drużynę treningu (gierka / turniej treningowy • +4 pkt do formy)
              </strong>
            </label>

            {trainingWinningEnabled && (
              <div style={{ marginTop: 12 }}>
                <input
                  className="field"
                  style={{ marginTop: 0, background: '#0c0a09' }}
                  value={trainingWinningLabel}
                  onChange={e => setTrainingWinningLabel(e.target.value)}
                  placeholder="Opcjonalna nazwa / opis zwycięskiej drużyny..."
                />
              </div>
            )}
          </div>
        )}

        {athletes.length > 0 && (
          <div className="test-card" style={{ marginTop: 18 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginBottom: 10 }}>
              <div>
                <strong style={{ fontSize: 14 }}>
                  {trainingStatus === 'completed'
                    ? '👥 Obecność, wygrani 👑, spóźnienia (⏰) i zaangażowanie (1–10)'
                    : '👥 Lista obecności / deklaracje zawodników przed treningiem'}
                </strong>
              </div>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className="secondary"
                  style={{ padding: '6px 10px', fontSize: 12, color: '#86efac' }}
                  onClick={() => setAllTrainingAthletesPresent(true)}
                >
                  ✓ Wszyscy obecni
                </button>
                {trainingStatus === 'completed' && (
                  <button
                    type="button"
                    className="secondary"
                    style={{ padding: '6px 10px', fontSize: 12 }}
                    onClick={() => setAllTrainingAthletesEngagement(8)}
                  >
                    Ustaw wszystkim 8/10
                  </button>
                )}
                <button
                  type="button"
                  className="secondary"
                  style={{ padding: '6px 10px', fontSize: 12 }}
                  onClick={() => setAllTrainingAthletesPresent(false)}
                >
                  Odznacz wszystkich
                </button>
              </div>
            </div>

            {athletePositionFilter !== 'Wszyscy' && (
              <div
                className="small-label"
                style={{
                  marginBottom: 8,
                  color: '#fcd34d',
                  lineHeight: 1.5
                }}
              >
                Widok pokazuje tylko: {athletePositionFilter}. Przed zapisem wróć do „Wszyscy”, jeśli chcesz uzupełnić obecność całej kadry; przyciski zbiorcze nadal dotyczą wszystkich.
              </div>
            )}

            <div className="train-att-row" style={{ color: '#a1a1aa', fontSize: 11, fontWeight: 700 }}>
              <div style={{ textAlign: 'center' }}>OBECNY</div>
              <div>ZAWODNIK</div>
              <div style={{ textAlign: 'center' }}>
                {trainingStatus === 'completed' && trainingWinningEnabled ? '👑 WYGRANA' : '—'}
              </div>
              <div style={{ textAlign: 'center' }}>
                {trainingStatus === 'completed' ? '⏰ SPÓŹN.' : 'DEKLARACJA'}
              </div>
              <div>
                {trainingStatus === 'completed' ? 'ZAANGAŻOWANIE TRENERA (1–10)' : 'STATUS'}
              </div>
            </div>

            {displayAthletesByPosition.map(athlete => {
              const draft = trainingDraftAttendance[athlete.id] ?? {
                present: false,
                late: false,
                winner: false,
                coachEngagement: 8
              }
              const editingSess =
                editingTrainingId !== null
                  ? trainingNotes.find(t => t.id === editingTrainingId)
                  : undefined
              const prevRec = editingSess?.attendance?.find(
                rec => rec.athleteId === athlete.id
              )
              const playerDecl = prevRec?.playerDeclared

              return (
                <div className="train-att-row" key={athlete.id}>
                  <div style={{ textAlign: 'center' }}>
                    <input
                      type="checkbox"
                      checked={draft.present}
                      onChange={e => toggleTrainingAthletePresent(athlete.id, e.target.checked)}
                      style={{ width: 19, height: 19, cursor: 'pointer', accentColor: '#ea580c' }}
                    />
                  </div>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: 13, color: draft.present ? '#ffffff' : '#71717a' }}>
                      {athlete.name}{' '}
                      {trainingStatus === 'completed' && trainingWinningEnabled && draft.winner && (
                        <span className="crown-pill" style={{ marginLeft: 6 }}>👑</span>
                      )}
                      {trainingStatus === 'completed' && draft.late && (
                        <span className="late-pill" style={{ marginLeft: 6 }}>⏰ Spóźniony</span>
                      )}
                    </div>
                    <div className="small-label">{athlete.position}</div>
                  </div>
                  <div style={{ textAlign: 'center' }}>
                    {trainingStatus === 'completed' && trainingWinningEnabled ? (
                      <input
                        type="checkbox"
                        checked={draft.winner}
                        disabled={!draft.present}
                        onChange={e => toggleTrainingAthleteWinner(athlete.id, e.target.checked)}
                        style={{
                          width: 19,
                          height: 19,
                          cursor: draft.present ? 'pointer' : 'not-allowed',
                          accentColor: '#f59e0b',
                          opacity: draft.present ? 1 : 0.3
                        }}
                      />
                    ) : (
                      <span className="small-label">—</span>
                    )}
                  </div>
                  <div style={{ textAlign: 'center' }}>
                    {trainingStatus === 'completed' ? (
                      <input
                        type="checkbox"
                        checked={draft.late}
                        disabled={!draft.present}
                        onChange={e => toggleTrainingAthleteLate(athlete.id, e.target.checked)}
                        style={{
                          width: 18,
                          height: 18,
                          cursor: draft.present ? 'pointer' : 'not-allowed',
                          accentColor: '#f59e0b',
                          opacity: draft.present ? 1 : 0.35
                        }}
                      />
                    ) : (
                      <span className="small-label">
                        {playerDecl === 'yes' ? '✓ Będzie' : playerDecl === 'no' ? '✕ Brak' : '—'}
                      </span>
                    )}
                  </div>
                  <div>
                    {trainingStatus === 'completed' ? (
                      draft.present ? (
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                          <input
                            className="range-input"
                            style={{ marginTop: 0, maxWidth: 180 }}
                            type="range"
                            min="1"
                            max="10"
                            step="1"
                            value={draft.coachEngagement}
                            onChange={e =>
                              setTrainingAthleteEngagement(athlete.id, Number(e.target.value))
                            }
                          />
                          <strong style={{ color: '#f97316', minWidth: 42 }}>
                            {draft.coachEngagement}/10
                          </strong>
                        </div>
                      ) : (
                        <span className="small-label" style={{ fontStyle: 'italic' }}>
                          Nieobecny
                        </span>
                      )
                    ) : (
                      <span className="small-label" style={{ fontStyle: 'italic' }}>
                        Ocena po treningu
                      </span>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        )}

        <label style={{ display: 'block', marginTop: 16 }}>
          <span style={{ color: '#fdba74', fontWeight: 700, fontSize: 13 }}>
            📋 Trening opisowy / plan zajęć dla zawodników (widoczny w Strefie Zawodnika)
          </span>
          <textarea
            className="field"
            rows={3}
            value={trainingDescriptive}
            onChange={e => setTrainingDescriptive(e.target.value)}
            placeholder="Wpisz opis treningu, cele jednostki, organizację gier lub wskazówki dla drużyny..."
          />
        </label>

        <div className="training-parts-grid">
          <label className="training-part-box">
            <div className="training-part-label">1. Część wstępna (Rozgrzewka)</div>
            <textarea
              className="field"
              rows={3}
              value={trainingIntro}
              onChange={e => setTrainingIntro(e.target.value)}
              placeholder="Np. 15 min — aktywacja, gra w dziadka 5v2..."
            />
          </label>

          <label className="training-part-box">
            <div className="training-part-label">2. Część główna</div>
            <textarea
              className="field"
              rows={3}
              value={trainingMain}
              onChange={e => setTrainingMain(e.target.value)}
              placeholder="Np. 45 min — gra pozycyjna, finalizacja..."
            />
          </label>

          <label className="training-part-box">
            <div className="training-part-label">3. Część końcowa</div>
            <textarea
              className="field"
              rows={3}
              value={trainingClosing}
              onChange={e => setTrainingClosing(e.target.value)}
              placeholder="Np. 15 min — gra turniejowa na 2 bramki..."
            />
          </label>
        </div>

        <div className="test-card" style={{ marginTop: 16 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
            <div>
              <strong style={{ fontSize: 14 }}>📷 Zdjęcia konspektu / tablicy taktycznej (widoczne dla zawodników)</strong>
            </div>
            <label className="secondary" style={{ cursor: 'pointer', display: 'inline-block', fontSize: 13 }}>
              + Wybierz zdjęcia konspektu
              <input
                type="file"
                accept="image/*"
                multiple
                onChange={handleTrainingImagesUpload}
                style={{ display: 'none' }}
              />
            </label>
          </div>

          {trainingImages.length > 0 && (
            <div className="training-images-grid">
              {trainingImages.map((src, idx) => (
                <div className="training-thumb-wrap" key={idx}>
                  <img
                    src={src}
                    alt={`Konspekt ${idx + 1}`}
                    className="training-thumb"
                    onClick={() => setPreviewImage(src)}
                  />
                  <button
                    type="button"
                    className="training-thumb-remove"
                    onClick={() => removeDraftTrainingImage(idx)}
                  >
                    ✕ Usuń
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {trainingStatus === 'completed' && (
          <div className="test-card" style={{ marginTop: 16 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
              <strong style={{ fontSize: 14 }}>Twoja ocena jakości treningu po zajęciach (1–10)</strong>
              {(() => {
                const styleInfo = getTrainingRatingStyle(trainingRating)
                return (
                  <span
                    style={{
                      padding: '5px 12px',
                      borderRadius: 8,
                      background: styleInfo.bg,
                      border: `1px solid ${styleInfo.border}`,
                      color: styleInfo.color,
                      fontWeight: 800,
                      fontSize: 15
                    }}
                  >
                    {trainingRating} / 10 — {styleInfo.label}
                  </span>
                )
              })()}
            </div>

            <input
              className="range-input"
              type="range"
              min="1"
              max="10"
              step="1"
              value={trainingRating}
              onChange={e => setTrainingRating(Number(e.target.value))}
            />
          </div>
        )}

        <label style={{ display: 'block', marginTop: 16 }}>
          <span style={{ color: '#fdba74', fontWeight: 700, fontSize: 13 }}>
            🔒 Twój prywatny komentarz / notatka trenera (ukryte przed zawodnikami)
          </span>
          <textarea
            className="field"
            rows={3}
            value={trainingComment}
            onChange={e => setTrainingComment(e.target.value)}
            placeholder="Np. Bardzo wysoka intensywność w małych grach..."
          />
        </label>

        <div style={{ marginTop: 20, display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <button className="primary" onClick={() => saveTrainingNote()}>
            {editingTrainingId !== null
              ? '✓ Zapisz zmiany'
              : trainingStatus === 'completed'
                ? '✓ Zapisz zakończony trening'
                : '+ Zapisz zaplanowany trening'}
          </button>
          {trainingStatus === 'planned' && (
            <button
              type="button"
              className="secondary"
              style={{ color: '#86efac', borderColor: '#21634b' }}
              onClick={() => saveTrainingNote('completed')}
            >
              ✓ Zapisz od razu jako Zakończony
            </button>
          )}
          {editingTrainingId !== null && (
            <button className="secondary" onClick={resetTrainingForm}>
              Anuluj edycję
            </button>
          )}
        </div>
      </section>

        </>
      )}
      {trainingCoachTab === 'list' && (
      <section className="panel">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
          <h2>📋 Zaplanowane i zakończone jednostki treningowe</h2>
          <span className="muted">{trainingNotes.length} wpisów</span>
        </div>

        {trainingNotes.length === 0 ? (
          <div className="empty-state">
            Nie dodałeś jeszcze żadnego treningu.
          </div>
        ) : trainingNotes.map(item => {
          const isCompleted = (item.status ?? 'completed') === 'completed'
          const ratingVal = item.rating ?? 8
          const styleInfo = getTrainingRatingStyle(ratingVal)
          const presentPlayers = Array.isArray(item.attendance)
            ? item.attendance.filter(a => a.present)
            : []
          const winningPlayers = item.winningTeamEnabled
            ? presentPlayers.filter(a => a.winner)
                .map(record => athletes.find(athlete => athlete.id === record.athleteId))
                .filter((athlete): athlete is Athlete => Boolean(athlete))
            : []

          return (
            <div className="test-card" key={item.id} style={{ padding: '11px 13px', marginTop: 8 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, flexWrap: 'wrap' }}>
                <div style={{ flex: 1, minWidth: 260 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    <input
                      type="date"
                      value={item.date}
                      onChange={e => updateTrainingInlineField(item.id, 'date', e.target.value)}
                      style={{
                        background: '#141211',
                        border: '1px solid #2e2521',
                        color: '#a1a1aa',
                        borderRadius: 6,
                        padding: '3px 7px',
                        fontSize: 12
                      }}
                    />

                    {isCompleted ? (
                      <>
                        <span className="auto-pill">✓ ZAKOŃCZONY</span>
                        <span
                          style={{
                            padding: '3px 10px',
                            borderRadius: 6,
                            background: styleInfo.bg,
                            border: `1px solid ${styleInfo.border}`,
                            color: styleInfo.color,
                            fontWeight: 800,
                            fontSize: 12
                          }}
                        >
                          Ocena: {ratingVal}/10
                        </span>
                      </>
                    ) : (
                      <span className="status-planned-pill">⏳ ZAPLANOWANY</span>
                    )}

                  </div>

                  <div style={{ marginTop: 6 }}>
                    <input
                      className="field"
                      style={{
                        marginTop: 0,
                        padding: '6px 9px',
                        fontSize: 14,
                        fontWeight: 700,
                        background: '#141211'
                      }}
                      value={item.title}
                      onChange={e => updateTrainingInlineField(item.id, 'title', e.target.value)}
                    />
                  </div>
                  {isCompleted && item.winningTeamEnabled && (
                    <div
                      className="winning-team-banner"
                      style={{
                        marginTop: 6,
                        padding: '9px 11px',
                        fontSize: 12,
                        lineHeight: 1.5,
                        borderColor: '#fbbf24',
                        boxShadow: '0 0 0 1px rgba(245, 158, 11, 0.18)'
                      }}
                    >
                      <strong style={{ display: 'block', fontSize: 13, color: '#fde68a' }}>
                        🏆 WYGRANA DRUŻYNA
                        {item.winningTeamLabel ? ` • ${item.winningTeamLabel}` : ''}
                      </strong>
                      <div style={{ marginTop: 4, color: '#fef3c7' }}>
                        {winningPlayers.length > 0
                          ? `Zwycięzcy: ${winningPlayers.map(player => player.name).join(' · ')}`
                          : 'Nie wskazano zawodników zwycięskiej drużyny.'}
                      </div>
                    </div>
                  )}
                </div>

                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  {!isCompleted && (
                    <button
                      className="primary"
                      style={{ padding: '8px 12px', fontSize: 12 }}
                      onClick={() => startEditTrainingNote(item, true)}
                    >
                      ✓ Zakończony (oceń)
                    </button>
                  )}
                  <button
                    className="secondary"
                    style={{ padding: '8px 12px', fontSize: 12 }}
                    onClick={() => startEditTrainingNote(item, false)}
                  >
                    Edytuj / Konspekt
                  </button>
                  <button
                    className="danger"
                    style={{ padding: '8px 12px', fontSize: 12 }}
                    onClick={() => deleteTrainingNote(item.id)}
                  >
                    Usuń
                  </button>
                </div>
              </div>

            </div>
          )
        })}
      </section>
      )}
    </>
  )
}
