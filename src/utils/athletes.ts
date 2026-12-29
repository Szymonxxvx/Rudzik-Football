import { positions } from '@/constants/positions'
import type { Athlete } from '@/types/athlete'

export function getPositionOrder(position: string) {
  const index = positions.indexOf(position as (typeof positions)[number])
  return index < 0 ? positions.length : index
}

export function sortAthletesByPosition<T extends Athlete>(players: T[]) {
  return [...players].sort(
    (a, b) =>
      getPositionOrder(a.position) - getPositionOrder(b.position) ||
      a.name.localeCompare(b.name, 'pl')
  )
}

export function getPlayerShirtNumber(name: string) {
  return name.match(/#(\d+)\s*$/)?.[1] ?? '—'
}

export function getAthleteShirtNumber(athlete: Athlete) {
  return typeof athlete.shirtNumber === 'number' && Number.isInteger(athlete.shirtNumber)
    ? String(athlete.shirtNumber)
    : getPlayerShirtNumber(athlete.name)
}

// Odfiltrowuje # oraz numery koszulek z inicjałów (np. Mati#1 -> MA, Paweł T#15 -> PT)
export function getPlayerInitials(fullName: string): string {
  const withoutTags = fullName.replace(/#\d*/g, ' ').trim()
  const parts = withoutTags
    .split(/\s+/)
    .map(p => p.replace(/[^a-zA-ZąćęłńóśźżĄĆĘŁŃÓŚŹŻ]/g, ''))
    .filter(Boolean)
  if (parts.length === 0) return '?'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
}

export function getShortPlayerName(fullName: string): string {
  const cleaned = fullName.replace(/#\d*/g, '').trim()
  const parts = cleaned.split(/\s+/).filter(Boolean)
  if (parts.length === 0) return fullName.trim()
  if (parts.length === 1) return parts[0]
  return `${parts[0]} ${parts[parts.length - 1][0]}.`
}

export function generateAthletePin(): string {
  const values = new Uint16Array(1)
  const limit = 65536 - (65536 % 9000)
  do {
    window.crypto.getRandomValues(values)
  } while (values[0] >= limit)
  return String(1000 + (values[0] % 9000))
}

export function withoutAthletePin(athlete: Athlete): Athlete {
  const visibleAthlete = { ...athlete }
  delete visibleAthlete.pin
  return visibleAthlete
}
