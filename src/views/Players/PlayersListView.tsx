import type { AppController } from '@/hooks/useAppController'
import { CoachReturnToPlay } from '@/views/ReturnToPlay/ReturnToPlay'
import { positions } from '@/constants/positions'
import { getAthleteShirtNumber } from '@/utils/athletes'

export function PlayersListView({ ctx }: { ctx: AppController }) {
  const { activeAthletes, athletePinInput, athletePositionFilter, athletes, deleteAthlete, displayAthletesByPosition, editAthlete, editingId, getStatsConsentStatus, injuredAthletes, name, position, returnToPlay, saveAthlete, setAthletePinInput, setEditingId, setName, setPosition, setSelectedAthlete, setShowReturnToPlay, showReturnToPlay } = ctx

  return (
    <>
      <div className="rtp-actions">
        <button className={showReturnToPlay ? 'primary' : 'secondary'} onClick={() => setShowReturnToPlay(!showReturnToPlay)}>
          Kontuzje i powrót do gry {returnToPlay.loaded && !returnToPlay.error && `(${injuredAthletes})`}
        </button>
      </div>
      {showReturnToPlay && <CoachReturnToPlay store={returnToPlay} athletes={athletes} />}
      <section className="panel">
        <h2>{editingId !== null ? 'Edytuj zawodnika' : 'Dodaj zawodnika'}</h2>
        <div className="test-grid">
          <label>
            <span className="muted">Pseudonim / nazwa zawodnika</span>
            <input className="field" value={name} onChange={e => setName(e.target.value)} placeholder="Wpisz pseudonim" />
          </label>
          <label>
            <span className="muted">Pozycja na boisku</span>
            <select className="field" value={position} onChange={e => setPosition(e.target.value)}>
              {positions.map(p => <option key={p}>{p}</option>)}
            </select>
          </label>
          <label>
            <span className="muted">Indywidualny PIN zawodnika (4 cyfry)</span>
            <input
              className="field"
              maxLength={8}
              value={athletePinInput}
              onChange={e => setAthletePinInput(e.target.value)}
              placeholder="Zostaw puste – wygeneruje się automatycznie"
            />
          </label>
        </div>
        {editingId !== null && (() => {
          const editedAthlete = athletes.find(athlete => athlete.id === editingId)
          return editedAthlete ? (
            <div className="muted" style={{ fontSize: 11, marginTop: 10 }}>
              {getStatsConsentStatus(editedAthlete)}
            </div>
          ) : null
        })()}
        <div style={{ marginTop: 20 }}>
          <button className="primary" onClick={saveAthlete}>
            {editingId !== null ? 'Zapisz zmiany' : '+ Dodaj zawodnika'}
          </button>
          {editingId !== null && (
            <button className="secondary" style={{ marginLeft: 10 }} onClick={() => {
              setEditingId(null)
              setName('')
              setPosition('Napastnik')
              setAthletePinInput('')
            }}>Anuluj</button>
          )}
        </div>
      </section>

      <section className="panel">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
          <h2>Kadra zawodników</h2>
          <span className="muted">
            {displayAthletesByPosition.length}
            {athletePositionFilter !== 'Wszyscy' && ` / ${activeAthletes.length}`} zawodników
          </span>
        </div>
        {activeAthletes.length === 0 ? (
          <div className="empty-state">Brak zawodników w aktywnej kadrze.</div>
        ) : displayAthletesByPosition.map(athlete => (
          <div className="athlete-row" key={athlete.id}>
            <div>
              <div style={{ fontWeight: 700, color: '#ffffff' }}>
                {athlete.name} <span className="muted" style={{ fontSize: 12 }}>#{getAthleteShirtNumber(athlete)}</span>
              </div>
              <div className="muted" style={{ fontSize: 13, marginTop: 5 }}>
                {athlete.position} • <span style={{ color: '#f97316' }}>PIN gracza: <strong>{athlete.pin}</strong></span>
              </div>
              <div className="muted" style={{ fontSize: 11, marginTop: 4 }}>
                {getStatsConsentStatus(athlete)}
              </div>
            </div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <button className="primary" onClick={() => setSelectedAthlete(athlete)}>Profil</button>
              <button className="secondary" onClick={() => editAthlete(athlete)}>Edytuj</button>
              <button className="danger" onClick={() => deleteAthlete(athlete.id)}>Usuń</button>
            </div>
          </div>
        ))}
      </section>
    </>
  )
}
