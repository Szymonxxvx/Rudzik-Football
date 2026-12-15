import { useState, type FormEvent } from 'react'

export type TransferAthlete = {
  id: number
  name: string
  position: string
  shirtNumber?: number
  inactive?: boolean
}

export type Arrival = {
  id: string
  name: string
  position: string
  shirtNumber?: number
  previousClub: string
  status: 'pending' | 'approved'
  athleteId?: number
}

export type Departure = {
  id: string
  athleteId: number
  name: string
  note: string
  status: 'pending' | 'approved'
}

export type PositionNeed = {
  id: string
  position: string
  priority: 'Pilne' | 'Średni' | 'Niski'
  note: string
  status: 'Szukamy' | 'W testach' | 'Obsadzone'
}

type Props = {
  athletes: TransferAthlete[]
  positions: readonly string[]
  arrivals: Arrival[]
  departures: Departure[]
  needs: PositionNeed[]
  cleanupDepartureIds: string[]
  onArrival: (arrival: Arrival) => boolean
  onApproveArrival: (id: string) => void
  onDeparture: (departure: Departure) => boolean
  onApproveDeparture: (id: string) => void
  onCleanupDeparture: (id: string) => void
  onNeedsChange: (needs: PositionNeed[]) => void
  onBack: () => void
}

const needPositions = ['Bramkarz', 'Obrońca', 'Pomocnik', 'Napastnik', 'ŚO', 'LO', 'PO', 'DP', 'ŚP', 'OP', 'LS', 'PS', 'N']

export default function Transfers({
  athletes, positions, arrivals, departures, needs, onArrival, onApproveArrival,
  onDeparture, onApproveDeparture, onCleanupDeparture, cleanupDepartureIds, onNeedsChange, onBack
}: Props) {
  const [tab, setTab] = useState<'arrivals' | 'departures' | 'needs'>('arrivals')
  const [name, setName] = useState('')
  const [position, setPosition] = useState(positions[0])
  const [number, setNumber] = useState('')
  const [club, setClub] = useState('')
  const [arrivalStatus, setArrivalStatus] = useState<Arrival['status']>('pending')
  const [athleteId, setAthleteId] = useState('')
  const [departureNote, setDepartureNote] = useState('')
  const [departureStatus, setDepartureStatus] = useState<Departure['status']>('pending')
  const [needPosition, setNeedPosition] = useState(positions[0])
  const [priority, setPriority] = useState<PositionNeed['priority']>('Średni')
  const [needNote, setNeedNote] = useState('')

  function submitArrival(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const shirtNumber = number === '' ? undefined : Number(number)
    if (!name.trim() || (shirtNumber !== undefined &&
      (!Number.isInteger(shirtNumber) || shirtNumber < 0 || shirtNumber > 99))) return
    if (onArrival({
      id: crypto.randomUUID(), name: name.trim(), position, shirtNumber,
      previousClub: club.trim(), status: arrivalStatus
    })) {
      setName('')
      setNumber('')
      setClub('')
      setArrivalStatus('pending')
    }
  }

  function submitDeparture(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const athlete = athletes.find(item => item.id === Number(athleteId) && !item.inactive)
    if (!athlete) return
    if (onDeparture({
      id: crypto.randomUUID(), athleteId: athlete.id, name: athlete.name,
      note: departureNote.trim(), status: departureStatus
    })) {
      setAthleteId('')
      setDepartureNote('')
      setDepartureStatus('pending')
    }
  }

  function submitNeed(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    onNeedsChange([...needs, {
      id: crypto.randomUUID(), position: needPosition, priority,
      note: needNote.trim(), status: 'Szukamy'
    }])
    setNeedNote('')
  }

  return (
    <>
      <button type="button" className="secondary" onClick={onBack} style={{ marginBottom: 16 }}>← Powrót do pulpitu</button>
      <section className="panel">
        <h2>🔄 Transfery</h2>
        <p className="muted">Ruchy kadrowe i potrzeby drużyny.</p>
        <div className="subtabs-bar" style={{ marginBottom: 20 }}>
          {([
            ['arrivals', 'Przyjścia'], ['departures', 'Odejścia'], ['needs', 'Potrzebne pozycje']
          ] as const).map(([key, label]) => (
            <button type="button" key={key} className={`subtab-btn ${tab === key ? 'active' : ''}`}
              aria-pressed={tab === key} onClick={() => setTab(key)}>{label}</button>
          ))}
        </div>

        {tab === 'arrivals' && <>
          <h3>Ruchy do klubu</h3>
          <form onSubmit={submitArrival}>
            <div className="test-grid">
              <label><span className="muted">Nazwa / Pseudonim *</span>
                <input className="field" required maxLength={100} value={name} onChange={e => setName(e.target.value)} placeholder="Wpisz pseudonim lub nazwę" /></label>
              <label><span className="muted">Pozycja</span>
                <select className="field" value={position} onChange={e => setPosition(e.target.value)}>{positions.map(p => <option key={p}>{p}</option>)}</select></label>
              <label><span className="muted">Numer na koszulce (opcjonalnie)</span>
                <input className="field" type="number" min="0" max="99" step="1" value={number} onChange={e => setNumber(e.target.value)} /></label>
              <label><span className="muted">Poprzedni klub (opcjonalnie)</span>
                <input className="field" maxLength={100} value={club} onChange={e => setClub(e.target.value)} /></label>
              <label><span className="muted">Status</span>
                <select className="field" value={arrivalStatus} onChange={e => setArrivalStatus(e.target.value as Arrival['status'])}>
                  <option value="pending">W trakcie</option><option value="approved">Zatwierdzony</option>
                </select></label>
            </div>
            <button className="primary" type="submit" style={{ marginTop: 16 }}>{arrivalStatus === 'approved' ? 'Zatwierdź transfer' : 'Dodaj przyjście'}</button>
          </form>
          <h3 style={{ marginTop: 24 }}>Lista przyjść</h3>
          {arrivals.length === 0 && <div className="empty-state">Brak przyjść.</div>}
          {arrivals.map(item => <div className="athlete-row" key={item.id}>
            <div><strong>{item.name}</strong><div className="muted">{item.position}{item.shirtNumber !== undefined ? ` • #${item.shirtNumber}` : ''}{item.previousClub ? ` • ${item.previousClub}` : ''} • {item.status === 'approved' ? 'Zatwierdzony' : 'W trakcie'}</div></div>
            {item.status === 'pending' && <button type="button" className="primary" onClick={() => onApproveArrival(item.id)}>Zatwierdź transfer</button>}
          </div>)}
        </>}

        {tab === 'departures' && <>
          <h3>Ruchy z klubu</h3>
          <p className="muted">Zatwierdzenie usuwa cele, wpisy w wyzwaniach, wyniki testów, normy, oceny formy i ankiety treningowe zawodnika. Statystyki meczowe i obecności na treningach pozostają zachowane.</p>
          <form onSubmit={submitDeparture}>
            <div className="test-grid">
              <label><span className="muted">Zawodnik *</span>
                <select className="field" required value={athleteId} onChange={e => setAthleteId(e.target.value)}>
                  <option value="">Wybierz zawodnika</option>
                  {athletes.filter(a => !a.inactive).map(a => <option key={a.id} value={a.id}>{a.name} • {a.position}</option>)}
                </select></label>
              <label><span className="muted">Notatka / powód (opcjonalnie)</span>
                <input className="field" maxLength={200} value={departureNote} onChange={e => setDepartureNote(e.target.value)} /></label>
              <label><span className="muted">Status</span>
                <select className="field" value={departureStatus} onChange={e => setDepartureStatus(e.target.value as Departure['status'])}>
                  <option value="pending">W trakcie</option><option value="approved">Zatwierdzony</option>
                </select></label>
            </div>
            <button className="primary" type="submit" style={{ marginTop: 16 }}>{departureStatus === 'approved' ? 'Zatwierdź odejście' : 'Dodaj odejście'}</button>
          </form>
          <h3 style={{ marginTop: 24 }}>Lista odejść</h3>
          {departures.length === 0 && <div className="empty-state">Brak odejść.</div>}
          {departures.map(item => <div className="athlete-row" key={item.id}>
            <div><strong>{item.name}</strong><div className="muted">{item.note && `${item.note} • `}{item.status === 'approved' ? 'Zatwierdzony' : 'W trakcie'}</div></div>
            {item.status === 'pending' && <button type="button" className="primary" onClick={() => onApproveDeparture(item.id)}>Zatwierdź odejście</button>}
            {cleanupDepartureIds.includes(item.id) && <button type="button" className="danger" onClick={() => onCleanupDeparture(item.id)}>Usuń pozostałe dane</button>}
          </div>)}
        </>}

        {tab === 'needs' && <>
          <h3>Zapotrzebowanie kadrowe</h3>
          <form onSubmit={submitNeed}>
            <div className="test-grid">
              <label><span className="muted">Pozycja</span>
                <select className="field" value={needPosition} onChange={e => setNeedPosition(e.target.value)}>{needPositions.map(p => <option key={p}>{p}</option>)}</select></label>
              <label><span className="muted">Priorytet</span>
                <select className="field" value={priority} onChange={e => setPriority(e.target.value as PositionNeed['priority'])}>
                  <option>Pilne</option><option>Średni</option><option>Niski</option>
                </select></label>
              <label><span className="muted">Uwaga / liczba graczy (opcjonalnie)</span>
                <input className="field" maxLength={200} value={needNote} onChange={e => setNeedNote(e.target.value)} /></label>
            </div>
            <button className="primary" type="submit" style={{ marginTop: 16 }}>Dodaj pozycję</button>
          </form>
          <h3 style={{ marginTop: 24 }}>Potrzebne pozycje</h3>
          {needs.length === 0 && <div className="empty-state">Brak potrzebnych pozycji.</div>}
          {needs.map(item => <div className="athlete-row" key={item.id}>
            <div><strong>{item.position}</strong><div className="muted">{item.priority}{item.note && ` • ${item.note}`}</div></div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <select aria-label={`Status pozycji ${item.position}`} className="field" value={item.status}
                onChange={e => onNeedsChange(needs.map(need => need.id === item.id ? { ...need, status: e.target.value as PositionNeed['status'] } : need))}>
                <option>Szukamy</option><option>W testach</option><option>Obsadzone</option>
              </select>
              <button type="button" className="danger" onClick={() => onNeedsChange(needs.filter(need => need.id !== item.id))}>Usuń</button>
            </div>
          </div>)}
        </>}
      </section>
    </>
  )
}
