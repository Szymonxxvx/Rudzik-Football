import { describe, expect, test } from 'vitest'
import type { Athlete } from '../src/types/athlete'
import { getAthleteShirtNumber, getPlayerInitials, getShortPlayerName, sortAthletesByPosition } from '../src/utils/athletes'
import { addDaysToDate, buildMonthCells, getWeekRangeForDate } from '../src/utils/dates'
import { getFormStatusInfo, normalizeFormScore } from '../src/utils/formScore'
import { bestAttempt, getDifference, parseAttempts } from '../src/utils/sportTests'
import { redactHiddenLineupsForStorage } from '../src/utils/matchStats'
import type { MatchRecord } from '../src/types/match'

const athlete = (id: number, name: string, position: string, shirtNumber?: number): Athlete => ({
  id,
  name,
  position,
  shirtNumber
})

test('local match cache excludes hidden lineup and tactics without modifying coach state', () => {
  const match: MatchRecord = {
    id: 1, date: '2027-01-02', opponent: 'Test', result: '—', hideLineup: true,
    formation: '1-4-3-3', coachPrivateNote: 'Tajny plan',
    setPieces: [{ id: 'a', name: 'A', category: 'penalty', note: '', players: [] }],
    playerStats: [{ athleteId: 1, role: 'starter', pitchSlotId: 'st', pitchRoleLabel: 'N', minutes: 90, goals: 0, assists: 0 }]
  }
  const cached = redactHiddenLineupsForStorage([match])[0]
  expect(cached).not.toHaveProperty('formation')
  expect(cached).not.toHaveProperty('setPieces')
  expect(cached).not.toHaveProperty('coachPrivateNote')
  expect(cached.playerStats[0]).not.toHaveProperty('role')
  expect(cached.playerStats[0]).not.toHaveProperty('pitchSlotId')
  expect(cached.playerStats[0]).not.toHaveProperty('minutes')
  expect(match.playerStats[0].role).toBe('starter')
  expect(redactHiddenLineupsForStorage([{ ...match, hideLineup: false }])[0].formation).toBe('1-4-3-3')
})

describe('utils/athletes', () => {
  test('sortuje zawodników według pozycji, a potem po nazwie', () => {
    const sorted = sortAthletesByPosition([
      athlete(1, 'Zbyszek', 'Napastnik'),
      athlete(2, 'Ola', 'Pomocnik'),
      athlete(3, 'Adam', 'Napastnik'),
      athlete(4, 'Marek', 'Bramkarz'),
      athlete(5, 'Bartek', 'Nieznana')
    ])
    expect(sorted.map(item => item.id)).toEqual([4, 2, 3, 1, 5])
  })

  test('numer koszulki z pola lub z nazwy', () => {
    expect(getAthleteShirtNumber(athlete(1, 'Mati', 'Pomocnik', 7))).toBe('7')
    expect(getAthleteShirtNumber(athlete(2, 'Paweł T#15', 'Pomocnik'))).toBe('15')
    expect(getAthleteShirtNumber(athlete(3, 'Bez numeru', 'Pomocnik'))).toBe('—')
  })

  test('inicjały i skrócone nazwy pomijają numer koszulki', () => {
    expect(getPlayerInitials('Mati#1')).toBe('MA')
    expect(getPlayerInitials('Paweł T#15')).toBe('PT')
    expect(getPlayerInitials('#')).toBe('?')
    expect(getShortPlayerName('Jan Kowalski#9')).toBe('Jan K.')
  })
})

describe('utils/dates', () => {
  test('zakres tygodnia od poniedziałku do niedzieli', () => {
    expect(getWeekRangeForDate('2026-12-29')).toEqual({ weekStart: '2026-12-28', weekEnd: '2027-01-03' })
    expect(getWeekRangeForDate('2027-01-03')).toEqual({ weekStart: '2026-12-28', weekEnd: '2027-01-03' })
  })

  test('dodawanie dni przechodzi przez granicę roku, a błędna data zostaje bez zmian', () => {
    expect(addDaysToDate('2026-12-30', 3)).toBe('2027-01-02')
    expect(addDaysToDate('nie-data', 3)).toBe('nie-data')
  })

  test('siatka miesiąca ma 42 dni i zaczyna się w poniedziałek', () => {
    const cells = buildMonthCells(2026, 11)
    expect(cells).toHaveLength(42)
    expect(cells[0]).toEqual({ dateStr: '2026-11-30', dayNumber: 30, inMonth: false })
    expect(cells.filter(cell => cell.inMonth)).toHaveLength(31)
  })
})

describe('utils/formScore', () => {
  test('normalizuje skalę 0–10 i 0–100 oraz ogranicza zakres', () => {
    expect(normalizeFormScore(7)).toBe(70)
    expect(normalizeFormScore(72.4)).toBe(72)
    expect(normalizeFormScore(250)).toBe(100)
    expect(normalizeFormScore(-5)).toBe(0)
    expect(normalizeFormScore(Number.NaN)).toBe(50)
  })

  test('progi statusów formy', () => {
    expect(getFormStatusInfo(80).label).toBe('Znakomita')
    expect(getFormStatusInfo(65).label).toBe('Dobra')
    expect(getFormStatusInfo(48).label).toBe('Neutralna')
    expect(getFormStatusInfo(47).label).toBe('Słabsza')
  })
})

describe('utils/sportTests', () => {
  test('parsuje próby z różnymi separatorami i odrzuca błędne wartości', () => {
    expect(parseAttempts('1.5; 2.5 3,4')).toEqual([1.5, 2.5, 3, 4])
    expect(parseAttempts('abc 0 -2 4')).toEqual([4])
  })

  test('najlepsza próba zależy od kierunku testu', () => {
    expect(bestAttempt([3, 1, 2], 'higher')).toBe(3)
    expect(bestAttempt([3, 1, 2], 'lower')).toBe(1)
    expect(bestAttempt([], 'higher')).toBeNull()
  })

  test('różnica względem normy ma znak zależny od kierunku', () => {
    expect(getDifference(8, 10, 'higher')).toBe(2)
    expect(getDifference(8, 10, 'lower')).toBe(-2)
  })
})
