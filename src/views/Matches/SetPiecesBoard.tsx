import { useRef, useState } from 'react'
import type { PointerEvent } from 'react'
import type { Athlete } from '@/types/athlete'
import type { SetPieceVariant } from '@/types/match'
import { getAthleteShirtNumber, getShortPlayerName } from '@/utils/athletes'
import {
  getSetPieceFocus, getSetPiecePlayerZone, getSetPieceTarget, getSetPieceZonePosition,
  getVisibleSetPiecePlayers, setPieceZoneLabels
} from '@/utils/setPieces'
import type { SetPieceZone } from '@/utils/setPieces'
import './SetPiecesBoard.css'

const categories: Record<SetPieceVariant['category'], string> = {
  'corner-attack': 'Rzut rożny w ataku',
  'corner-defense': 'Rzut rożny w obronie',
  'free-kick': 'Rzut wolny',
  penalty: 'Rzut karny',
  other: 'Inny'
}

const clampPercentage = (value: number) => Math.max(0, Math.min(100, Math.round(value)))
const zones: SetPieceZone[] = ['near', 'center', 'far']

export function SetPiecesBoard({ variants, starters, onChange }: {
  variants: SetPieceVariant[]
  starters: Athlete[]
  onChange?: (variants: SetPieceVariant[]) => void
}) {
  const [selectedId, setSelectedId] = useState('')
  const [athleteId, setAthleteId] = useState('')
  const [viewOverride, setViewOverride] = useState<{ key: string, view: 'full' | 'attack' | 'defense' } | null>(null)
  const [dragPreview, setDragPreview] = useState<{ athleteId: number, x: number, y: number } | null>(null)
  const markerLayerRef = useRef<HTMLDivElement>(null)
  const dragRef = useRef<{ pointerId: number, athleteId: number, startX: number, startY: number, moved: boolean } | null>(null)
  const selected = variants.find(variant => variant.id === selectedId) ?? variants[0]
  const viewKey = selected ? `${selected.id}:${selected.category}:${selected.goal ?? ''}` : ''
  const automaticView = selected ? getSetPieceFocus(selected) : 'full'
  const view = viewOverride?.key === viewKey ? viewOverride.view : automaticView
  const selectedStarter = athleteId ? starters.find(athlete => athlete.id === Number(athleteId)) : undefined
  const visiblePlayers = selected ? getVisibleSetPiecePlayers(selected.players, starters) : []
  const hiddenCount = (selected?.players.length ?? 0) - visiblePlayers.length
  const marker = visiblePlayers.find(player => player.athleteId === selectedStarter?.id)
  const target = selected ? getSetPieceTarget(selected) : 'attack'
  const physicalZones: SetPieceZone[] = selected?.deliverySide === 'right'
    ? ['far', 'center', 'near'] : zones

  function update(patch: Partial<SetPieceVariant>) {
    if (selected && onChange) onChange(variants.map(variant =>
      variant.id === selected.id ? { ...variant, ...patch } : variant
    ))
  }

  function placePlayer(id: number, x: number, y: number) {
    if (!selected || !onChange || !starters.some(athlete => athlete.id === id)) return
    update({ players: [...selected.players.filter(player => player.athleteId !== id), {
      athleteId: id,
      x: clampPercentage(x),
      y: clampPercentage(y)
    }] })
  }

  function coordinates(clientX: number, clientY: number) {
    const rect = markerLayerRef.current?.getBoundingClientRect()
    if (!rect || rect.width <= 0 || rect.height <= 0) return null
    return {
      x: clampPercentage((clientX - rect.left) / rect.width * 100),
      y: clampPercentage((clientY - rect.top) / rect.height * 100)
    }
  }

  function moveMarker(event: PointerEvent<HTMLButtonElement>, finish = false) {
    const drag = dragRef.current
    if (!drag || drag.pointerId !== event.pointerId) return
    if (Math.hypot(event.clientX - drag.startX, event.clientY - drag.startY) >= 5) drag.moved = true
    const position = drag.moved ? coordinates(event.clientX, event.clientY) : null
    if (finish) {
      if (position) placePlayer(drag.athleteId, position.x, position.y)
      dragRef.current = null
      setDragPreview(null)
    } else if (position) {
      setDragPreview({ athleteId: drag.athleteId, ...position })
    }
  }

  function addVariant(copy?: SetPieceVariant) {
    if (!onChange || variants.length >= 30) return
    const id = crypto.randomUUID()
    onChange([...variants, copy
      ? { ...copy, id, name: `${copy.name} (kopia)`.slice(0, 80), players: copy.players.map(player => ({ ...player })) }
      : { id, name: `Wariant ${variants.length + 1}`, category: 'corner-attack', note: '', players: [] }])
    setSelectedId(id)
    setAthleteId('')
  }

  return (
    <div className="slider-box set-piece-container" style={{ marginTop: 14 }}>
      <h3 style={{ marginTop: 0 }}>Stałe fragmenty gry</h3>
      {onChange && <p className="muted">Wybierz zawodnika i kliknij boisko lub przeciągnij jego pionek. Warianty widzą zawodnicy po odkryciu składu.</p>}
      {starters.length === 0 && <p className="muted">Najpierw wybierz i zapisz pierwszy skład meczu, aby ustawić zawodników na tablicy SFG.</p>}
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        {variants.map(variant => (
          <button type="button" className={variant.id === selected?.id ? 'primary' : 'secondary'} key={variant.id}
            onClick={() => { setSelectedId(variant.id); setAthleteId(''); setViewOverride(null) }}>{variant.name.trim() || 'Wariant bez nazwy'}</button>
        ))}
        {onChange && <button type="button" className="secondary" disabled={variants.length >= 30} onClick={() => addVariant()}>+ Wariant</button>}
      </div>
      {!selected ? <p className="muted">Brak wariantów SFG.</p> : (
        <>
          {onChange ? (
            <div className="test-grid" style={{ marginTop: 12 }}>
              <label>Nazwa wariantu
                <input className="field" maxLength={80} value={selected.name} onChange={event => update({ name: event.target.value })} />
              </label>
              <label>Rodzaj
                <select className="field" value={selected.category}
                  onChange={event => { setViewOverride(null); update({ category: event.target.value as SetPieceVariant['category'] }) }}>
                  {Object.entries(categories).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
                </select>
              </label>
              <label>Zawodnik
                <select className="field" value={selectedStarter ? athleteId : ''} disabled={starters.length === 0}
                  onChange={event => setAthleteId(event.target.value)}>
                  <option value="">Wybierz zawodnika</option>
                  {starters.map(athlete => <option key={athlete.id} value={athlete.id}>{athlete.name}</option>)}
                </select>
              </label>
              {!selected.category.startsWith('corner-') && <label>Docelowa bramka
                <select className="field" value={selected.goal ?? 'attack'}
                  onChange={event => { setViewOverride(null); update({ goal: event.target.value === 'defense' ? 'defense' : 'attack' }) }}>
                  <option value="attack">Bramka przeciwnika</option>
                  <option value="defense">Własna bramka</option>
                </select>
              </label>}
              <label>Strona rozegrania (na tablicy)
                <select className="field" value={selected.deliverySide ?? 'left'}
                  onChange={event => update({ deliverySide: event.target.value === 'right' ? 'right' : 'left' })}>
                  <option value="left">Lewa</option>
                  <option value="right">Prawa</option>
                </select>
              </label>
            </div>
          ) : <p>{categories[selected.category]}</p>}
          {onChange && hiddenCount > 0 && (
            <p className="muted">Ukryto pionki poza pierwszym składem: {hiddenCount}. Wrócą po ponownym przypisaniu zawodników do XI.</p>
          )}
          <div className="set-piece-zone-legend" aria-label="Legenda stref bramkowych">
            <strong>Strefy: {target === 'attack' ? 'bramka przeciwnika' : 'własna bramka'} · rozegranie z {selected.deliverySide === 'right' ? 'prawej' : 'lewej'} strony tablicy</strong>
            {zones.map(zone => {
              const names = visiblePlayers
                .filter(player => getSetPiecePlayerZone(selected, player) === zone)
                .map(player => starters.find(athlete => athlete.id === player.athleteId)?.name)
                .filter((name): name is string => Boolean(name))
              return (
                <div key={zone} className="set-piece-zone-entry">
                  <span className={`set-piece-zone-key set-piece-zone-key--${zone}`} aria-hidden="true" />
                  <span><strong>{setPieceZoneLabels[zone]}:</strong> {names.length ? names.join(', ') : '—'}</span>
                </div>
              )
            })}
          </div>
          {onChange && selectedStarter && (
            <div className="set-piece-zone-controls" aria-label={`Ustaw strefę: ${selectedStarter.name}`}>
              {zones.map(zone => (
                <button type="button" className="secondary" key={zone} onClick={() => {
                  const position = getSetPieceZonePosition(selected, zone)
                  placePlayer(selectedStarter.id, position.x, position.y)
                }}>{setPieceZoneLabels[zone]}</button>
              ))}
            </div>
          )}
          <div className="set-piece-view-controls">
            <button type="button" className="secondary" aria-pressed={view === 'full'}
              onClick={() => setViewOverride({ key: viewKey, view: 'full' })}>Całe boisko</button>
            <button type="button" className="secondary" aria-pressed={view === 'attack'}
              onClick={() => setViewOverride({ key: viewKey, view: 'attack' })}>Bramka przeciwnika</button>
            <button type="button" className="secondary" aria-pressed={view === 'defense'}
              onClick={() => setViewOverride({ key: viewKey, view: 'defense' })}>Własna bramka</button>
          </div>
          <div className="pitch-board set-piece-board" style={{ marginTop: 12 }}>
            <div className={`set-piece-field set-piece-field--${view}`}>
            <div className="pitch-box-top" /><div className="pitch-half-line" />
            <div className="pitch-center-circle" /><div className="pitch-box-bottom" />
            <div className="set-piece-goal-area set-piece-goal-area--top" />
            <div className="set-piece-goal-area set-piece-goal-area--bottom" />
            <div className="set-piece-goal set-piece-goal--top" aria-label="Bramka przeciwnika" role="img" />
            <div className="set-piece-goal set-piece-goal--bottom" aria-label="Własna bramka" role="img" />
            {onChange && (
              <button type="button" aria-label="Ustaw wybranego zawodnika na boisku" disabled={!selectedStarter}
                style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', border: 0, background: 'transparent' }}
                onClick={event => {
                  if (!selectedStarter) return
                  if (event.detail === 0) {
                    placePlayer(selectedStarter.id, 50, view === 'attack' ? 25 : view === 'defense' ? 75 : 50)
                    return
                  }
                  const position = coordinates(event.clientX, event.clientY)
                  if (position) placePlayer(selectedStarter.id, position.x, position.y)
                }} />
            )}
            <div className="set-piece-marker-layer" ref={markerLayerRef}>
              <div className={`set-piece-zones set-piece-zones--${target}`} aria-hidden="true">
                {physicalZones.map(zone => <span key={zone} className={`set-piece-zone-band set-piece-zone-band--${zone}`} />)}
              </div>
              {visiblePlayers.map(player => {
                const athlete = starters.find(item => item.id === player.athleteId)
                if (!athlete) return null
                const number = getAthleteShirtNumber(athlete)
                const position = dragPreview?.athleteId === player.athleteId ? dragPreview : player
                return (
                  <button type="button" key={player.athleteId}
                    className={`set-piece-marker${athleteId === String(player.athleteId) ? ' selected' : ''}`} disabled={!onChange}
                    style={{ left: `${clampPercentage(position.x)}%`, top: `${clampPercentage(position.y)}%` }}
                    onPointerDown={event => {
                      if (!onChange || event.button !== 0) return
                      setAthleteId(String(player.athleteId))
                      dragRef.current = { pointerId: event.pointerId, athleteId: player.athleteId, startX: event.clientX, startY: event.clientY, moved: false }
                      event.currentTarget.setPointerCapture(event.pointerId)
                    }}
                    onPointerMove={event => moveMarker(event)}
                    onPointerUp={event => moveMarker(event, true)}
                    onPointerCancel={() => { dragRef.current = null; setDragPreview(null) }}
                    onClick={() => setAthleteId(String(player.athleteId))}
                    title={athlete.name} aria-label={`${athlete.name}, pozycja ${player.x}, ${player.y}`}>
                    <span className="set-piece-marker-label">{number === '—' ? '' : `#${number} `}{getShortPlayerName(athlete.name)}</span>
                  </button>
                )
              })}
            </div>
            </div>
          </div>
          {onChange && marker && (
            <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginTop: 10 }}>
              <label>Pozycja pozioma
                <input type="range" min="0" max="100" value={marker.x} onChange={event => placePlayer(marker.athleteId, Number(event.target.value), marker.y)} />
              </label>
              <label>Pozycja pionowa
                <input type="range" min="0" max="100" value={marker.y} onChange={event => placePlayer(marker.athleteId, marker.x, Number(event.target.value))} />
              </label>
              <button type="button" className="secondary" onClick={() => update({ players: selected.players.filter(player => player.athleteId !== marker.athleteId) })}>Usuń pionek</button>
            </div>
          )}
          {onChange ? (
            <>
              <label style={{ display: 'block', marginTop: 12 }}>Notatka / kierunek zagrania
                <textarea className="field" maxLength={1000} rows={2} value={selected.note} onChange={event => update({ note: event.target.value })} />
              </label>
              <div style={{ display: 'flex', gap: 8, marginTop: 8, flexWrap: 'wrap' }}>
                <button type="button" className="secondary" disabled={variants.length >= 30} onClick={() => addVariant(selected)}>Duplikuj wariant</button>
                <button type="button" className="danger" onClick={() => {
                  if (window.confirm(`Usunąć wariant „${selected.name}”?`)) {
                    onChange(variants.filter(variant => variant.id !== selected.id))
                    setSelectedId('')
                    setAthleteId('')
                  }
                }}>Usuń wariant</button>
              </div>
            </>
          ) : selected.note && <p style={{ whiteSpace: 'pre-wrap' }}>{selected.note}</p>}
        </>
      )}
    </div>
  )
}
