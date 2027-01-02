import {
  getSession,
  isRecord,
  isSameOriginRequest,
  readAppState,
  readBody,
  sendMethodNotAllowed,
  setNoStore,
  writeAppState
} from '../server/security.js'
import type { ApiRequest, ApiResponse } from '../server/security.js'
import { nextStateUpdatedAt } from '../server/state-version.js'

export default async function handler(request: ApiRequest, response: ApiResponse) {
  setNoStore(response)
  if (request.method !== 'POST') {
    sendMethodNotAllowed(response, 'POST')
    return
  }
  if (!isSameOriginRequest(request)) {
    response.status(403).json({ error: 'Niedozwolone źródło żądania.' })
    return
  }
  const session = getSession(request)
  if (!session || session.role !== 'player' || session.athleteId === undefined) {
    response.status(401).json({ error: 'Wymagane logowanie zawodnika.' })
    return
  }
  const body = readBody(request)
  if (!body || !Number.isSafeInteger(body.measurementId) ||
      typeof body.comment !== 'string' || body.comment.length > 2000) {
    response.status(400).json({ error: 'Nieprawidłowy komentarz lub wynik testu.' })
    return
  }
  try {
    const state = await readAppState()
    const athlete = Array.isArray(state.athletes)
      ? state.athletes.find(item => isRecord(item) && item.id === session.athleteId)
      : undefined
    if (!isRecord(athlete) || athlete.inactive === true ||
        typeof athlete.statsConsentAcceptedAt !== 'string' ||
        Number.isNaN(Date.parse(athlete.statsConsentAcceptedAt))) {
      response.status(403).json({ error: 'Sesja zawodnika jest nieaktywna.' })
      return
    }
    if (!Array.isArray(state.measurements)) {
      response.status(404).json({ error: 'Nie znaleziono wyniku testu.' })
      return
    }
    const matches = state.measurements.filter(item =>
      isRecord(item) && item.id === body.measurementId && item.athleteId === session.athleteId
    )
    if (matches.length !== 1) {
      response.status(404).json({ error: 'Nie znaleziono wyniku testu.' })
      return
    }
    const playerComment = body.comment.trim()
    const previous = matches[0]
    const previousTime = isRecord(previous) && typeof previous.playerCommentUpdatedAt === 'string'
      ? Date.parse(previous.playerCommentUpdatedAt)
      : Number.NaN
    const playerCommentUpdatedAt = new Date(Math.max(Date.now(),
      Number.isFinite(previousTime) ? previousTime + 1 : 0)).toISOString()
    const measurements = state.measurements.map(item =>
      isRecord(item) && item.id === body.measurementId && item.athleteId === session.athleteId
        ? { ...item, playerComment, playerCommentUpdatedAt }
        : item
    )
    await writeAppState({ ...state, measurements, updatedAt: nextStateUpdatedAt(state.updatedAt) })
    response.status(200).json({ ok: true, playerComment, playerCommentUpdatedAt })
  } catch (error) {
    console.error('Could not save player test comment.', error)
    response.status(503).json({ error: 'Nie udało się zapisać komentarza do testu.' })
  }
}
