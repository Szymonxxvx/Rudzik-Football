import { useCallback, useEffect, useRef, useState } from 'react'
import './ReturnToPlay.css'

type Status = 'Wyłączony całkowicie' | 'Trening indywidualny' | 'Wyleczony'
type Feeling = 'Bez bólu (0–1/10)' | 'Lekki dyskomfort (2–3/10)' | 'Ból — przerwa (4+/10)'
type Exercise = { id: string; name: string; dose: string; tip: string; image: string; completedAt: string | null }
type Report = { id: string; feeling: Feeling; comment: string; createdAt: string }
type InjuryData = { name: string; status: Status; returnDate: string; recommendations: string; createdAt: string; exercises: Exercise[]; reports: Report[] }
export type Injury = { id: string; athlete_id: number; revision: number; data: InjuryData }
type Action = { action: 'save'; data: InjuryData } | { action: 'delete' } |
  { action: 'completion'; exerciseId: string; completed: boolean } |
  { action: 'report'; reportId: string; feeling: Feeling; comment: string }
type Pending = { injury: Injury; action: Action }
type Athlete = { id: number; name: string; inactive?: boolean }

const statuses: Status[] = ['Wyłączony całkowicie', 'Trening indywidualny', 'Wyleczony']
const feelings: Feeling[] = ['Bez bólu (0–1/10)', 'Lekki dyskomfort (2–3/10)', 'Ból — przerwa (4+/10)']
const templates = ['Izometria dwugłowego', 'Wspięcia na palce jednonóż', 'Mostek biodrowy (Glute Bridge)', 'Stabilizacja stawu skokowego']
const blankExercise = () => ({ name: '', dose: '', tip: '', image: '' })
const id = () => crypto.randomUUID()

async function request(method: 'GET' | 'POST', body?: object): Promise<Record<string, unknown>> {
  const response = await fetch('/api/return-to-play', {
    method, credentials: 'same-origin',
    headers: method === 'POST' ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined
  })
  const result: unknown = await response.json()
  if (!response.ok) {
    const message = typeof result === 'object' && result !== null && 'error' in result && typeof result.error === 'string'
      ? result.error : `Błąd połączenia (${response.status}).`
    throw new Error(message)
  }
  if (typeof result !== 'object' || result === null || Array.isArray(result)) throw new Error('Nieprawidłowa odpowiedź serwera.')
  return result as Record<string, unknown>
}

// The hook and its views share the same session-scoped store.
// eslint-disable-next-line react-refresh/only-export-components
export function useReturnToPlay(role: 'coach' | 'player' | null, athleteId: number | null) {
  const [records, setRecords] = useState<Injury[]>([])
  const [loaded, setLoaded] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [pending, setPending] = useState<Pending | null>(null)
  const generation = useRef(0)
  const mutationVersion = useRef(0)
  const refreshVersion = useRef(0)
  const blocked = useRef(false)
  const pendingRef = useRef<Pending | null>(null)

  const refresh = useCallback(async () => {
    if (!role || blocked.current) return
    const currentGeneration = generation.current
    const currentMutation = mutationVersion.current
    const currentRefresh = ++refreshVersion.current
    try {
      const result = await request('GET')
      if (currentGeneration !== generation.current || currentMutation !== mutationVersion.current ||
          currentRefresh !== refreshVersion.current || blocked.current) return
      if (!Array.isArray(result.records)) throw new Error('Nieprawidłowa lista urazów.')
      setRecords(result.records as Injury[])
      setLoaded(true)
      setError('')
    } catch (err) {
      if (currentGeneration !== generation.current || currentMutation !== mutationVersion.current ||
          currentRefresh !== refreshVersion.current || blocked.current) return
      setError(err instanceof Error ? err.message : 'Nie udało się pobrać kontuzji.')
    }
  }, [role])

  useEffect(() => {
    generation.current += 1
    blocked.current = false
    pendingRef.current = null
    const timer = window.setTimeout(() => {
      setRecords([])
      setLoaded(false)
      setError('')
      setBusy(false)
      setPending(null)
      if (role && (role === 'coach' || athleteId !== null)) void refresh()
    }, 0)
    const interval = window.setInterval(() => {
      if (role && (role === 'coach' || athleteId !== null)) void refresh()
    }, 30000)
    return () => { window.clearTimeout(timer); window.clearInterval(interval); generation.current += 1 }
  }, [role, athleteId, refresh])

  useEffect(() => {
    if (!pending) return
    const warn = (event: BeforeUnloadEvent) => { event.preventDefault(); event.returnValue = '' }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [pending])

  const send = async (item: Pending) => {
    const currentGeneration = generation.current
    setBusy(true)
    try {
      const result = await request('POST', {
        id: item.injury.id, athleteId: item.injury.athlete_id, revision: item.injury.revision, ...item.action
      })
      if (generation.current !== currentGeneration) return
      if (item.action.action === 'delete') {
        setRecords(current => current.filter(record => record.id !== item.injury.id))
      } else {
        if (!result.record || typeof result.record !== 'object') throw new Error('Nieprawidłowa odpowiedź zapisu.')
        const saved = result.record as Injury
        setRecords(current => [...current.filter(record => record.id !== saved.id), saved])
      }
      pendingRef.current = null
      setPending(null)
      blocked.current = false
      setError('')
      setLoaded(true)
      void refresh()
    } catch (err) {
      if (generation.current !== currentGeneration) return
      setError(err instanceof Error ? err.message : 'Nie udało się zapisać planu.')
    } finally {
      if (generation.current === currentGeneration) setBusy(false)
    }
  }

  const change = (injury: Injury, action: Action, optimistic?: Injury) => {
    if (blocked.current) return
    mutationVersion.current += 1
    blocked.current = true
    const item = { injury, action }
    pendingRef.current = item
    setPending(item)
    if (optimistic) setRecords(current => [...current.filter(record => record.id !== optimistic.id), optimistic])
    void send(item)
  }
  const discardAndRefresh = () => {
    if (!window.confirm('Odrzucić niezapisane zmiany i pobrać dane z chmury?')) return
    mutationVersion.current += 1
    pendingRef.current = null
    blocked.current = false
    setPending(null)
    setLoaded(false)
    void refresh()
  }

  return {
    records, loaded, error, busy, pending: !!pending,
    refresh, retry: () => { if (pendingRef.current) void send(pendingRef.current); else void refresh() },
    discardAndRefresh, change
  }
}

export type ReturnToPlayStore = ReturnType<typeof useReturnToPlay>

export function ReturnToPlayNotice({ store }: { store: ReturnToPlayStore }) {
  if (!store.error && !store.pending) return null
  return <div className="rtp-notice" role="status">
    {store.error ? <>⚠️ {store.error} {store.pending && 'Zmiana jest tylko w pamięci tej karty — nie zamykaj jej przed ponowieniem.'}</> : 'Zapisywanie planu do chmury…'}
    {store.error && <div className="rtp-actions">
      <button type="button" className="secondary" disabled={store.busy} onClick={store.retry}>Spróbuj ponownie</button>
      {store.pending && <button type="button" className="secondary" disabled={store.busy} onClick={store.discardAndRefresh}>Odrzuć zmianę i odśwież</button>}
    </div>}
  </div>
}

function Progress({ exercises }: { exercises: Exercise[] }) {
  const done = exercises.filter(exercise => exercise.completedAt !== null).length
  const percent = exercises.length ? Math.round(done / exercises.length * 100) : 0
  return <div className="rtp-progress">
    <div>{done}/{exercises.length} ćwiczeń • {percent}%</div>
    <div className="rtp-track" role="progressbar" aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100}>
      <div style={{ width: `${percent}%` }} />
    </div>
  </div>
}

function ImagePreview({ image }: { image: string }) {
  return image ? <details><summary>Podgląd schematu / zdjęcia</summary>
    <a href={image} target="_blank" rel="noopener noreferrer">Otwórz obraz w nowej karcie</a>
    <img className="rtp-image" src={image} alt="Schemat ćwiczenia" referrerPolicy="no-referrer" />
  </details> : null
}

function CoachInjury({ injury, store }: { injury: Injury; store: ReturnToPlayStore }) {
  const [draft, setDraft] = useState(injury.data)
  const [exercise, setExercise] = useState(blankExercise)
  const [editing, setEditing] = useState<string | null>(null)
  const disabled = store.pending || store.busy
  const save = (data: InjuryData) => store.change(injury, { action: 'save', data }, { ...injury, data })
  const saveExercise = () => {
    if (!exercise.name.trim()) return
    if (exercise.image && !/^https?:\/\//i.test(exercise.image)) {
      window.alert('Link do obrazu musi zaczynać się od http:// lub https://.')
      return
    }
    const existing = injury.data.exercises.find(item => item.id === editing)
    const next: Exercise = { ...exercise, name: exercise.name.trim(), id: existing?.id ?? id(), completedAt: existing?.completedAt ?? null }
    save({ ...draft, exercises: existing
      ? injury.data.exercises.map(item => item.id === existing.id ? next : item)
      : [...injury.data.exercises, next] })
    setExercise(blankExercise())
    setEditing(null)
  }
  return <article className="rtp-card">
    <div className="rtp-grid">
      <label>Rodzaj / rejon urazu<input className="field" maxLength={200} value={draft.name} onChange={e => setDraft({ ...draft, name: e.target.value })} /></label>
      <label>Status<select className="field" value={draft.status} onChange={e => setDraft({ ...draft, status: e.target.value as Status })}>{statuses.map(status => <option key={status}>{status}</option>)}</select></label>
      <label>Szacowana data powrotu<input className="field" type="date" value={draft.returnDate} onChange={e => setDraft({ ...draft, returnDate: e.target.value })} /></label>
    </div>
    <label>Zalecenia / ograniczenia<textarea className="field" maxLength={2000} value={draft.recommendations} onChange={e => setDraft({ ...draft, recommendations: e.target.value })} /></label>
    <div className="rtp-actions">
      <button className="primary" type="button" disabled={disabled || !draft.name.trim()} onClick={() => save(draft)}>Zapisz uraz</button>
      {injury.data.status !== 'Wyleczony' && <button className="secondary" type="button" disabled={disabled || !draft.name.trim()} onClick={() => save({ ...draft, status: 'Wyleczony' })}>Oznacz jako wyleczony</button>}
      <button className="danger" type="button" disabled={disabled} onClick={() => {
        if (window.confirm('Trwale usunąć ten uraz wraz z ćwiczeniami i raportami?')) store.change(injury, { action: 'delete' })
      }}>Usuń historię urazu</button>
    </div>
    <p className="muted">Utworzono: {new Date(injury.data.createdAt).toLocaleString('pl-PL')}</p>
    <h4>Plan ćwiczeń</h4>
    <Progress exercises={injury.data.exercises} />
    {injury.data.exercises.map(item => <div className="rtp-exercise" key={item.id}>
      <div><strong>{item.name}</strong> {item.dose && <span className="rtp-badge">{item.dose}</span>}
        <div className="muted">{item.tip}</div>
        <div className="muted">{item.completedAt ? `✓ Wykonano: ${new Date(item.completedAt).toLocaleString('pl-PL')}` : 'Nieukończone'}</div>
        <ImagePreview image={item.image} />
      </div>
      <div className="rtp-actions">
        <button type="button" className="secondary" disabled={disabled} onClick={() => { setEditing(item.id); setExercise({ name: item.name, dose: item.dose, tip: item.tip, image: item.image }) }}>Edytuj</button>
        <button type="button" className="danger" disabled={disabled} onClick={() => {
          if (window.confirm('Usunąć ćwiczenie z planu?')) save({ ...draft, exercises: injury.data.exercises.filter(entry => entry.id !== item.id) })
        }}>Usuń</button>
      </div>
    </div>)}
    <div className="rtp-actions">{templates.map(template => <button key={template} type="button" className="secondary" disabled={disabled} onClick={() => { setEditing(null); setExercise({ ...blankExercise(), name: template }) }}>{template}</button>)}</div>
    <div className="rtp-grid">
      <label>Nazwa ćwiczenia *<input className="field" maxLength={200} value={exercise.name} onChange={e => setExercise({ ...exercise, name: e.target.value })} /></label>
      <label>Serie × powtórzenia / czas<input className="field" maxLength={200} value={exercise.dose} onChange={e => setExercise({ ...exercise, dose: e.target.value })} placeholder="np. 3 × 30 sek." /></label>
      <label>Link do zdjęcia / schematu<input className="field" type="url" maxLength={2048} value={exercise.image} onChange={e => setExercise({ ...exercise, image: e.target.value })} placeholder="https://…" /></label>
    </div>
    <label>Wskazówka / tempo / zasada bólu<textarea className="field" maxLength={2000} value={exercise.tip} onChange={e => setExercise({ ...exercise, tip: e.target.value })} /></label>
    <div className="rtp-actions"><button type="button" className="primary" disabled={disabled || !exercise.name.trim()} onClick={saveExercise}>{editing ? 'Zapisz ćwiczenie' : '+ Dodaj ćwiczenie'}</button>
      {editing && <button type="button" className="secondary" onClick={() => { setEditing(null); setExercise(blankExercise()) }}>Anuluj</button>}</div>
    <h4>Ostatnie raporty zawodnika</h4>
    {injury.data.reports.length === 0 ? <p className="muted">Brak raportów.</p> : [...injury.data.reports].reverse().slice(0, 10).map(report =>
      <div className="rtp-report" key={report.id}><strong>{report.feeling}</strong> <span className="muted">• {new Date(report.createdAt).toLocaleString('pl-PL')}</span>{report.comment && <div>{report.comment}</div>}</div>)}
  </article>
}

export function CoachReturnToPlay({ store, athletes, selectedId }: { store: ReturnToPlayStore; athletes: Athlete[]; selectedId?: number }) {
  const [choice, setChoice] = useState<number | ''>(selectedId ?? '')
  const [name, setName] = useState('')
  const athleteId = selectedId ?? choice
  const visible = store.records.filter(record => record.athlete_id === athleteId)
    .sort((a, b) => b.data.createdAt.localeCompare(a.data.createdAt))
  const create = () => {
    if (athleteId === '' || !name.trim()) return
    const injury: Injury = { id: id(), athlete_id: athleteId, revision: 0, data: {
      name: name.trim(), status: 'Wyłączony całkowicie', returnDate: '', recommendations: '',
      createdAt: new Date().toISOString(), exercises: [], reports: []
    } }
    store.change(injury, { action: 'save', data: injury.data }, injury)
    setName('')
  }
  return <section className="panel rtp">
    <h2>Kontuzje i powrót do gry</h2>
    <p className="muted">Dane o zdrowiu są wrażliwe również przy użyciu pseudonimów. Wpisuj tylko niezbędne informacje.</p>
    <ReturnToPlayNotice store={store} />
    {!store.loaded && !store.error && <p className="muted">Wczytywanie danych…</p>}
    <label>Zawodnik<select className="field" value={athleteId} disabled={selectedId !== undefined} onChange={e => setChoice(e.target.value ? Number(e.target.value) : '')}>
      <option value="">Wybierz zawodnika</option>{athletes.map(athlete => <option key={athlete.id} value={athlete.id}>{athlete.name}{athlete.inactive ? ' (nieaktywny)' : ''}</option>)}</select></label>
    {athleteId !== '' && <>
      <div className="rtp-actions"><input className="field" maxLength={200} value={name} onChange={e => setName(e.target.value)} placeholder="Rodzaj / rejon nowego urazu" />
        <button type="button" className="primary" disabled={store.pending || store.busy || !name.trim()} onClick={create}>+ Dodaj uraz</button></div>
      {visible.length === 0 && store.loaded && !store.error && <p className="muted">Brak wpisów w historii tego zawodnika.</p>}
      {visible.map(injury => <CoachInjury key={`${injury.id}:${injury.revision}`} injury={injury} store={store} />)}
    </>}
  </section>
}

function PlayerInjury({ injury, store }: { injury: Injury; store: ReturnToPlayStore }) {
  const [feeling, setFeeling] = useState<Feeling | ''>('')
  const [comment, setComment] = useState('')
  const disabled = store.pending || store.busy
  return <article className="rtp-card">
    <h3>{injury.data.name}</h3>
    <span className="rtp-badge">{injury.data.status}</span>
    {injury.data.returnDate && <p>Orientacyjny powrót: {injury.data.returnDate}</p>}
    <Progress exercises={injury.data.exercises} />
    {injury.data.recommendations && <div className="rtp-recommendations"><strong>Zalecenia trenera</strong><div>{injury.data.recommendations}</div></div>}
    {injury.data.exercises.map(exercise => <div className="rtp-exercise" key={exercise.id}>
      <label className="rtp-check"><input type="checkbox" checked={!!exercise.completedAt} disabled={disabled}
        onChange={event => {
          const completed = event.target.checked
          const data = { ...injury.data, exercises: injury.data.exercises.map(item => item.id === exercise.id ? { ...item, completedAt: completed ? new Date().toISOString() : null } : item) }
          store.change(injury, { action: 'completion', exerciseId: exercise.id, completed }, { ...injury, data })
        }} />
        <span><strong>{exercise.name}</strong> {exercise.dose && <span className="rtp-badge">{exercise.dose}</span>}
          {exercise.tip && <span className="rtp-tip">{exercise.tip}</span>}
          {exercise.completedAt && <span className="rtp-tip">✓ {new Date(exercise.completedAt).toLocaleString('pl-PL')}</span>}</span></label>
      <ImagePreview image={exercise.image} />
    </div>)}
    <h4>Raport po treningu</h4>
    <div className="rtp-actions">{feelings.map(item => <button key={item} type="button" className={feeling === item ? 'primary' : 'secondary'} aria-pressed={feeling === item} disabled={disabled} onClick={() => setFeeling(item)}>{item}</button>)}</div>
    <label>Komentarz (opcjonalnie)<textarea className="field" maxLength={500} value={comment} onChange={e => setComment(e.target.value)} /></label>
    <button type="button" className="primary" disabled={disabled || !feeling} onClick={() => {
      if (!feeling) return
      const reportId = id()
      const report: Report = { id: reportId, feeling, comment: comment.trim(), createdAt: new Date().toISOString() }
      store.change(injury, { action: 'report', reportId, feeling, comment }, { ...injury, data: { ...injury.data, reports: [...injury.data.reports, report] } })
      setFeeling('')
      setComment('')
    }}>Wyślij raport do trenera</button>
  </article>
}

export function PlayerReturnToPlay({ store, athleteId }: { store: ReturnToPlayStore; athleteId: number }) {
  const active = store.records.filter(record => record.athlete_id === athleteId &&
    (record.data.status === 'Wyłączony całkowicie' || record.data.status === 'Trening indywidualny'))
  if (!active.length && !store.error && !store.pending) return null
  return <section className="panel rtp"><h2>Twój plan powrotu / Trening indywidualny</h2>
    <ReturnToPlayNotice store={store} />
    {active.map(injury => <PlayerInjury key={injury.id} injury={injury} store={store} />)}
  </section>
}
