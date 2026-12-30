import { useState, type FormEvent } from 'react'
import { calculateRast, type RastMethod, type RastResult } from '@/utils/rast'

type AthleteOption = { id: number; name: string; position: string; shirtNumber?: number }

function format(value: number): string {
  return value.toLocaleString('pl-PL', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

function parsePositive(value: string): number | null {
  const text = value.trim().replace(',', '.')
  if (!/^(?:\d+(?:\.\d*)?|\.\d+)$/.test(text)) return null
  const number = Number(text)
  return Number.isFinite(number) && number > 0 ? number : null
}

function Metrics({ items }: { items: Array<[string, number, string]> }) {
  return <div className="test-grid">
    {items.map(([label, value, unit]) => <div className="result-box" key={`${label}-${unit}`}>
      <div className="small-label">{label}</div>
      <div className="result-value" style={{ fontSize: 18 }}>{format(value)} <span style={{ fontSize: 12 }}>{unit}</span></div>
    </div>)}
  </div>
}

export function RastResultView({ result }: { result: RastResult }) {
  const power = result.power
  return <div>
    <div className="muted" style={{ margin: '12px 0', fontSize: 13 }}>
      {result.method === 'power' ? 'Pełny protokół z masą ciała' : 'Analiza z samych czasów'} • Dystans: {result.distance} m
      {power && ` • Masa: ${format(power.mass)} kg`}
    </div>
    <Metrics items={[
      ['Suma 6 biegów', result.totalTime, 's'],
      ['Najszybszy czas T_min', result.minTime, 's'],
      ['Najwolniejszy czas T_max', result.maxTime, 's'],
      ['Czas idealny 6×Min', result.idealTime, 's'],
      ['Różnica Max − Min', result.timeDifference, 's'],
      ['Średni czas', result.averageTime, 's'],
      ['Prędkość Max', result.maxSpeedKmh, 'km/h'],
      ['Prędkość Max', result.maxSpeedMs, 'm/s'],
      ['Prędkość Średnia', result.averageSpeedKmh, 'km/h'],
      ['Spadek tempa', result.fatiguePercent, '%'],
      [`Największy skok zmęczenia (${result.largestTimeChangeIndex + 1}→${result.largestTimeChangeIndex + 2})`, result.largestTimeChange, 's']
    ]} />
    <div className="result-box">
      <strong>{result.profile}</strong>
      <div className="muted" style={{ marginTop: 6 }}>{result.enduranceLabel}</div>
    </div>
    {power && <>
      <h3 style={{ marginTop: 20 }}>Moc i wskaźnik zmęczenia</h3>
      <Metrics items={[
        ['Suma mocy', power.total, 'W'],
        ['Moc Max P_max', power.max, 'W'],
        ['Moc Min P_min', power.min, 'W'],
        ['Moc Średnia P_avg', power.average, 'W'],
        ['Różnica P_max − P_min', power.difference, 'W'],
        ['Moc względna Max', power.relativeMax, 'W/kg'],
        ['Moc względna Min', power.relativeMin, 'W/kg'],
        ['Moc względna Średnia', power.relativeAverage, 'W/kg'],
        ['Fatigue Index FI', power.fatigueIndex, 'W/s'],
        ['Spadek mocy', power.declinePercent, '%']
      ]} />
      <div className="result-box"><strong>{power.assessment}</strong><div className="muted" style={{ marginTop: 6 }}>{power.description}</div></div>
    </>}
    <details className="result-box" style={{ marginTop: 16 }}>
      <summary style={{ cursor: 'pointer', fontWeight: 700 }}>Szczegóły odcinków 1–6</summary>
      <div className="table-scroll" style={{ marginTop: 12 }}>
        <table style={{ width: '100%', minWidth: power ? 600 : 400, textAlign: 'left', fontSize: 13 }}>
          <thead><tr><th>Odcinek</th><th>Czas (s)</th><th>Prędkość (km/h)</th><th>Zmiana czasu (s)</th>{power && <><th>Moc (W)</th><th>Zmiana mocy (W)</th></>}</tr></thead>
          <tbody>{result.times.map((time, index) => <tr key={index}>
            <td>{index + 1}</td><td>{format(time)}</td><td>{format(result.speedsKmh[index])}</td>
            <td>{index === 0 ? '—' : `${index}→${index + 1}: ${format(result.timeChanges[index - 1])}`}</td>
            {power && <><td>{format(power.values[index])}</td><td>{index === 0 ? '—' : format(power.changes[index - 1])}</td></>}
          </tr>)}</tbody>
        </table>
      </div>
      <div className="help-text">Dodatnia zmiana czasu oznacza zwolnienie.</div>
    </details>
  </div>
}

export default function RastTest({ athletes, onSave }: {
  athletes: AthleteOption[]
  onSave: (athleteId: number, date: string, result: RastResult) => boolean
}) {
  const [athleteId, setAthleteId] = useState('')
  const [date, setDate] = useState(() => new Date().toLocaleDateString('en-CA'))
  const [method, setMethod] = useState<RastMethod>('times')
  const [times, setTimes] = useState<string[]>(() => Array(6).fill(''))
  const [mass, setMass] = useState('')
  const [error, setError] = useState('')
  const parsedTimes = times.map(parsePositive)
  const parsedMass = parsePositive(mass)
  const result = parsedTimes.every((time): time is number => time !== null) &&
    (method === 'times' || parsedMass !== null)
    ? calculateRast(parsedTimes, method, parsedMass ?? undefined)
    : null

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!athletes.some(athlete => String(athlete.id) === athleteId)) {
      setError('Wybierz zawodnika z aktywnej kadry.')
      return
    }
    if (!date) {
      setError('Wybierz datę testu.')
      return
    }
    if (!result) {
      setError('Wpisz sześć dodatnich, prawidłowych czasów oraz, dla pełnego protokołu, dodatnią masę ciała.')
      return
    }
    if (onSave(Number(athleteId), date, result)) {
      setTimes(Array(6).fill(''))
      setMass('')
      setError('')
    }
  }

  return <form onSubmit={submit} noValidate>
    <div className="test-grid">
      <label><span className="muted">Zawodnik</span>
        <select className="field" value={athleteId} onChange={event => {
          setAthleteId(event.target.value)
          setTimes(Array(6).fill(''))
          setMass('')
          setError('')
        }}>
          <option value="">Wybierz zawodnika z kadry</option>
          {athletes.map(athlete => <option key={athlete.id} value={athlete.id}>
            {athlete.name}{athlete.shirtNumber !== undefined ? ` • #${athlete.shirtNumber}` : ''} • {athlete.position}
          </option>)}
        </select></label>
      <label><span className="muted">Data testu</span>
        <input className="field" type="date" value={date} onChange={event => setDate(event.target.value)} /></label>
    </div>
    <div style={{ marginTop: 18 }}><strong>Metoda obliczeniowa</strong></div>
    <div className="subtabs-bar" style={{ marginTop: 8 }} role="group" aria-label="Metoda RAST">
      <button type="button" className={`subtab-btn ${method === 'times' ? 'active' : ''}`} aria-pressed={method === 'times'} onClick={() => setMethod('times')}>1. Z samych czasów</button>
      <button type="button" className={`subtab-btn ${method === 'power' ? 'active' : ''}`} aria-pressed={method === 'power'} onClick={() => setMethod('power')}>2. Pełny protokół z masą ciała</button>
    </div>
    <p className="muted" style={{ fontSize: 13 }}>Dystans odcinka: 35 m • Wpisz sześć czasów w sekundach.</p>
    {method === 'power' && <label style={{ display: 'block', maxWidth: 250 }}>
      <span className="muted">Masa ciała (kg)</span>
      <input className="field" type="text" inputMode="decimal" value={mass} onChange={event => setMass(event.target.value)} />
    </label>}
    <div className="test-grid" style={{ marginTop: 14 }}>
      {times.map((time, index) => <label key={index}>
        <span className="muted">T{index + 1} (s)</span>
        <input className="field" type="text" inputMode="decimal" value={time} onChange={event => {
          const value = event.target.value
          setTimes(current => current.map((item, i) => i === index ? value : item))
        }} />
      </label>)}
    </div>
    {result ? <RastResultView result={result} /> : <p className="help-text">Wyniki pojawią się po wpisaniu kompletu prawidłowych danych.</p>}
    {error && <p role="alert" style={{ color: '#fecaca' }}>{error}</p>}
    <button className="primary" type="submit" style={{ marginTop: 18 }}>Zapisz wynik testu</button>
  </form>
}
