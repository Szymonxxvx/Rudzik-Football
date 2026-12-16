function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

const statuses = ['Wyłączony całkowicie', 'Trening indywidualny', 'Wyleczony']
const feelings = ['Bez bólu (0–1/10)', 'Lekki dyskomfort (2–3/10)', 'Ból — przerwa (4+/10)']

function text(value: unknown, limit: number, required = false): value is string {
  return typeof value === 'string' && value.length <= limit && (!required || value.trim().length > 0)
}

function timestamp(value: unknown): boolean {
  return typeof value === 'string' && value.length <= 40 && !Number.isNaN(Date.parse(value))
}

export function validInjury(value: unknown): value is Record<string, unknown> {
  if (!isRecord(value) || !text(value.name, 200, true) ||
      typeof value.status !== 'string' || !statuses.includes(value.status) ||
      !text(value.returnDate, 10) ||
      (value.returnDate !== '' && !/^\d{4}-\d{2}-\d{2}$/.test(value.returnDate)) ||
      !text(value.recommendations, 2000) || !timestamp(value.createdAt) ||
      !Array.isArray(value.exercises) || value.exercises.length > 100 ||
      !Array.isArray(value.reports) || value.reports.length > 500) return false
  const ids = new Set<string>()
  for (const exercise of value.exercises) {
    if (!isRecord(exercise) || !text(exercise.id, 80, true) || ids.has(exercise.id) ||
        !text(exercise.name, 200, true) || !text(exercise.dose, 200) ||
        !text(exercise.tip, 2000) || !text(exercise.image, 2048) ||
        (exercise.image !== '' && !/^https?:\/\//i.test(exercise.image)) ||
        (exercise.completedAt !== null && !timestamp(exercise.completedAt))) return false
    ids.add(exercise.id)
  }
  return value.reports.every(report =>
    isRecord(report) && text(report.id, 80, true) &&
    typeof report.feeling === 'string' && feelings.includes(report.feeling) &&
    text(report.comment, 500) && timestamp(report.createdAt)
  )
}

export function applyPlayerAction(data: Record<string, unknown>, action: Record<string, unknown>, now: string) {
  if (!validInjury(data) || data.status === 'Wyleczony') throw new Error('Plan nie jest aktywny.')
  if (action.action === 'completion') {
    if (typeof action.exerciseId !== 'string' || typeof action.completed !== 'boolean') {
      throw new Error('Nieprawidłowe ćwiczenie.')
    }
    let found = false
    const exercises = (data.exercises as Record<string, unknown>[]).map(exercise => {
      if (exercise.id !== action.exerciseId) return exercise
      found = true
      return { ...exercise, completedAt: action.completed ? now : null }
    })
    if (!found) throw new Error('Nie znaleziono ćwiczenia.')
    return { ...data, exercises }
  }
  if (action.action === 'report') {
    if (typeof action.feeling !== 'string' || !feelings.includes(action.feeling) ||
        !text(action.comment, 500) || !text(action.reportId, 80, true) ||
        (data.reports as Record<string, unknown>[]).some(report => report.id === action.reportId) ||
        (data.reports as unknown[]).length >= 500) throw new Error('Nieprawidłowy raport.')
    return {
      ...data,
      reports: [...data.reports as unknown[], {
        id: action.reportId, feeling: action.feeling, comment: action.comment.trim(), createdAt: now
      }]
    }
  }
  throw new Error('Niedozwolona operacja.')
}
