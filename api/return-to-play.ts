import {
  getAdminClient, getSession, isRecord, isSameOriginRequest, readAppState, readBody,
  sendMethodNotAllowed, setNoStore
} from '../server/security.js'
import type { ApiRequest, ApiResponse } from '../server/security.js'
import { applyPlayerAction, validInjury } from '../server/return-to-play.js'

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

export default async function handler(request: ApiRequest, response: ApiResponse) {
  setNoStore(response)
  if (request.method !== 'GET' && request.method !== 'POST') {
    sendMethodNotAllowed(response, 'GET, POST')
    return
  }
  if (!isSameOriginRequest(request)) {
    response.status(403).json({ error: 'Niedozwolone źródło żądania.' })
    return
  }
  const session = getSession(request)
  if (!session) {
    response.status(401).json({ error: 'Wymagane logowanie.' })
    return
  }
  try {
    const state = await readAppState()
    const roster = Array.isArray(state.athletes) ? state.athletes.filter(isRecord) : []
    if (session.role === 'player') {
      const athlete = roster.find(item => item.id === session.athleteId && item.inactive !== true)
      if (!athlete || typeof athlete.statsConsentAcceptedAt !== 'string' ||
          Number.isNaN(Date.parse(athlete.statsConsentAcceptedAt))) {
        response.status(403).json({ error: 'Sesja zawodnika jest nieaktywna.' })
        return
      }
    }
    const db = getAdminClient()
    if (request.method === 'GET') {
      let query = db.from('return_to_play').select('id, athlete_id, revision, data')
      if (session.role === 'player') query = query.eq('athlete_id', session.athleteId)
      const { data, error } = await query
      if (error) throw error
      response.status(200).json({ records: data })
      return
    }
    const body = readBody(request)
    if (!body || typeof body.id !== 'string' || !uuid.test(body.id) ||
        !Number.isSafeInteger(body.athleteId) || typeof body.athleteId !== 'number' ||
        !Number.isSafeInteger(body.revision) || typeof body.revision !== 'number' || body.revision < 0 ||
        !roster.some(item => item.id === body.athleteId)) {
      response.status(400).json({ error: 'Nieprawidłowy identyfikator lub wersja wpisu.' })
      return
    }
    if (session.role === 'player' && session.athleteId !== body.athleteId) {
      response.status(403).json({ error: 'Brak dostępu do planu.' })
      return
    }
    if (session.role === 'coach' && body.action === 'save' && body.revision === 0) {
      if (!validInjury(body.data)) {
        response.status(400).json({ error: 'Nieprawidłowe dane urazu.' })
        return
      }
      const { data, error } = await db.from('return_to_play').insert({
        id: body.id, athlete_id: body.athleteId, revision: 1, data: body.data
      }).select('id, athlete_id, revision, data').single()
      if (error?.code === '23505') {
        response.status(409).json({ error: 'Wpis już istnieje. Odśwież dane, aby sprawdzić wynik zapisu.' })
        return
      }
      if (error) throw error
      response.status(200).json({ record: data })
      return
    }
    const { data: current, error: readError } = await db.from('return_to_play')
      .select('id, athlete_id, revision, data').eq('id', body.id).eq('athlete_id', body.athleteId).maybeSingle()
    if (readError) throw readError
    if (!current || current.revision !== body.revision) {
      response.status(409).json({ error: 'Plan został zmieniony w innym miejscu. Odśwież dane przed zapisem.' })
      return
    }
    if (session.role === 'coach' && body.action === 'delete') {
      const { data, error } = await db.from('return_to_play').delete()
        .eq('id', body.id).eq('revision', body.revision).select('id')
      if (error) throw error
      if (!data.length) {
        response.status(409).json({ error: 'Plan został zmieniony. Odśwież dane.' })
        return
      }
      response.status(200).json({ ok: true })
      return
    }
    let next: Record<string, unknown>
    if (session.role === 'coach' && body.action === 'save' && validInjury(body.data)) {
      next = body.data
    } else if (session.role === 'player' && isRecord(current.data)) {
      try {
        next = applyPlayerAction(current.data, body, new Date().toISOString())
      } catch {
        response.status(400).json({ error: 'Nieprawidłowa lub niedozwolona zmiana planu.' })
        return
      }
    } else {
      response.status(400).json({ error: 'Nieprawidłowa lub niedozwolona zmiana planu.' })
      return
    }
    const { data, error } = await db.from('return_to_play').update({
      data: next, revision: body.revision + 1, updated_at: new Date().toISOString()
    }).eq('id', body.id).eq('revision', body.revision).select('id, athlete_id, revision, data').maybeSingle()
    if (error) throw error
    if (!data) {
      response.status(409).json({ error: 'Plan został zmieniony. Odśwież dane.' })
      return
    }
    response.status(200).json({ record: data })
  } catch (error) {
    console.error('Return-to-play storage error:', error)
    response.status(503).json({ error: 'Nie udało się połączyć z bazą kontuzji. Sprawdź migrację i połączenie.' })
  }
}
