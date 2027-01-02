import { describe, expect, test } from 'vitest'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import type { Athlete } from '../src/types/athlete'
import type { SetPieceVariant } from '../src/types/match'
import {
  getPitchSlotCandidates, getSetPieceFocus, getSetPiecePlayerZone, getSetPieceZonePosition,
  getVisibleSetPiecePlayers
} from '../src/utils/setPieces'
import type { SetPieceZone } from '../src/utils/setPieces'
import { SetPiecesBoard } from '../src/views/Matches/SetPiecesBoard'

const athletes: Athlete[] = [
  { id: 1, name: 'Pierwszy', position: 'Pomocnik' },
  { id: 2, name: 'Drugi', position: 'Pomocnik' },
  { id: 3, name: 'Rezerwowy', position: 'Pomocnik' },
  { id: 4, name: 'Nieaktywny', position: 'Pomocnik', inactive: true }
]

describe('SFG i wybór składu', () => {
  test('dobiera bramkę do rodzaju SFG i kierunku rzutu wolnego', () => {
    const variant: SetPieceVariant = { id: 'a', name: 'A', category: 'corner-attack', note: '', players: [] }
    expect(getSetPieceFocus(variant)).toBe('attack')
    expect(getSetPieceFocus({ ...variant, category: 'corner-defense' })).toBe('defense')
    expect(getSetPieceFocus({ ...variant, category: 'free-kick' })).toBe('attack')
    expect(getSetPieceFocus({ ...variant, category: 'free-kick', goal: 'defense' })).toBe('defense')
    expect(getSetPieceFocus({ ...variant, category: 'penalty' })).toBe('full')
  })

  test('renderuje obie bramki i przybliża obronę przy rożnym przeciwnika', () => {
    const variants: SetPieceVariant[] = [{
      id: 'a', name: 'Rożny', category: 'corner-defense', note: '', players: []
    }]
    const html = renderToStaticMarkup(createElement(SetPiecesBoard, { variants, starters: athletes }))
    expect(html).toContain('set-piece-field--defense')
    expect(html).toContain('aria-label="Bramka przeciwnika"')
    expect(html).toContain('aria-label="Własna bramka"')
    expect(html).toContain('set-piece-goal-area--top')
    expect(html).toContain('set-piece-goal-area--bottom')
  })

  test('przypina do stref zależnie od strony i bramki, a przesunięcie zmienia legendę', () => {
    const zones: SetPieceZone[] = ['near', 'center', 'far']
    const variant: SetPieceVariant = { id: 'a', name: 'A', category: 'corner-attack', note: '', players: [] }
    for (const category of ['corner-attack', 'corner-defense', 'free-kick'] as const) {
      for (const deliverySide of ['left', 'right'] as const) {
        const current = { ...variant, category, deliverySide, goal: 'defense' as const }
        for (const zone of zones) {
          expect(getSetPiecePlayerZone(current, getSetPieceZonePosition(current, zone))).toBe(zone)
        }
        expect(getSetPiecePlayerZone(current, { x: 50, y: 50 })).toBeNull()
      }
    }
    expect(getSetPieceZonePosition(variant, 'near').x).toBe(17)
    expect(getSetPieceZonePosition({ ...variant, deliverySide: 'right' }, 'near').x).toBe(83)
    expect(getSetPiecePlayerZone(variant, { x: 33, y: 14 })).toBe('near')
    expect(getSetPiecePlayerZone(variant, { x: 34, y: 14 })).toBe('center')
    expect(getSetPiecePlayerZone(variant, { x: 34, y: 15 })).toBeNull()
  })

  test('legenda pokazuje wyłącznie widocznych zawodników obecnych w strefach', () => {
    const variants: SetPieceVariant[] = [{
      id: 'a', name: 'A', category: 'corner-defense', deliverySide: 'right', note: '',
      players: [
        { athleteId: 1, x: 83, y: 93 },
        { athleteId: 2, x: 50, y: 50 },
        { athleteId: 3, x: 17, y: 93 }
      ]
    }]
    const html = renderToStaticMarkup(createElement(SetPiecesBoard, { variants, starters: athletes.slice(0, 2) }))
    expect(html).toContain('Bliższy słupek:</strong> Pierwszy')
    expect(html).toContain('Środek bramki:</strong> —')
    expect(html).toContain('Dalszy słupek:</strong> —')
    expect(html).not.toContain('Rezerwowy')
  })

  test('ukrywa pionek poza XI bez zmiany zapisanych danych i przywraca go po powrocie', () => {
    const players: SetPieceVariant['players'] = [
      { athleteId: 1, x: 0, y: 100 },
      { athleteId: 2, x: 75, y: 20 }
    ]
    expect(getVisibleSetPiecePlayers(players, [athletes[0]])).toEqual([players[0]])
    expect(getVisibleSetPiecePlayers(players, [])).toEqual([])
    expect(getVisibleSetPiecePlayers(players, athletes.slice(0, 2))).toEqual(players)
    expect(players).toEqual([
      { athleteId: 1, x: 0, y: 100 },
      { athleteId: 2, x: 75, y: 20 }
    ])
  })

  test('ukrywa pozostałych starterów, zachowuje bieżącego i pozwala awansować rezerwowego', () => {
    const drafts = {
      1: { played: true, role: 'starter' as const },
      2: { played: true, role: 'starter' as const },
      3: { played: true, role: 'bench' as const }
    }
    expect(getPitchSlotCandidates(athletes, drafts, 1).map(athlete => athlete.id)).toEqual([1, 3])
    expect(getPitchSlotCandidates(athletes, drafts).map(athlete => athlete.id)).toEqual([3])
    expect(getPitchSlotCandidates(athletes, drafts, 4).map(athlete => athlete.id)).toEqual([3, 4])
  })

  test('pokazuje na tablicy i w selekcie tylko zawodników z XI', () => {
    const variants: SetPieceVariant[] = [{
      id: 'a', name: 'Wariant', category: 'penalty', note: '',
      players: [{ athleteId: 1, x: 0, y: 0 }, { athleteId: 3, x: 50, y: 50 }]
    }]
    const render = (starters: Athlete[], editable: boolean) => renderToStaticMarkup(
      createElement(SetPiecesBoard, { variants, starters, onChange: editable ? () => {} : undefined })
    )
    for (const html of [render(athletes.slice(0, 2), true), render(athletes.slice(0, 2), false)]) {
      expect(html).toContain('Pierwszy')
      expect(html).not.toContain('Rezerwowy')
    }
    const empty = render([], true)
    expect(empty).toContain('Najpierw wybierz i zapisz pierwszy skład meczu')
    expect(empty).not.toContain('Pierwszy')
  })
})
