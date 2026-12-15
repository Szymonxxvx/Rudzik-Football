import {
  ApiRequest,
  ApiResponse,
  getSession,
  isRecord,
  isSameOriginRequest,
  mergePlayerPayload,
  readAppState,
  readBody,
  redactOtherRastMeasurements,
  sendMethodNotAllowed,
  setNoStore,
  writeAppState
} from '../server/security.js'

function respondError(response: ApiResponse, status: number, message: string) {
  response.status(status).json({ error: message })
}

function hasStatsConsent(state: Record<string, unknown>, athleteId: number) {
  if (!Array.isArray(state.athletes)) return false
  const athlete = state.athletes.find(
    item => isRecord(item) && item.id === athleteId
  )
  return isRecord(athlete) &&
    athlete.inactive !== true &&
    typeof athlete.statsConsentAcceptedAt === 'string' &&
    !Number.isNaN(Date.parse(athlete.statsConsentAcceptedAt))
}

function withoutPin(athlete: Record<string, unknown>) {
  const visibleAthlete = { ...athlete }
  delete visibleAthlete.pin
  return visibleAthlete
}

function publicRoster(state: Record<string, unknown>) {
  const athletes = Array.isArray(state.athletes) ? state.athletes : []
  return athletes.flatMap(athlete => {
    if (!isRecord(athlete) || typeof athlete.id !== 'number' || athlete.inactive === true) return []
    return [{
      id: athlete.id,
      name: typeof athlete.name === 'string' ? athlete.name : '',
      position: typeof athlete.position === 'string' ? athlete.position : '',
      shirtNumber: typeof athlete.shirtNumber === 'number' ? athlete.shirtNumber : undefined
    }]
  })
}

export default async function handler(request: ApiRequest, response: ApiResponse) {
  setNoStore(response)
  if (request.method !== 'GET' && request.method !== 'POST') {
    sendMethodNotAllowed(response, 'GET, POST')
    return
  }
  if (!isSameOriginRequest(request)) {
    respondError(response, 403, 'Request origin is not allowed.')
    return
  }

  let state: Record<string, unknown>
  try {
    state = await readAppState()
  } catch (error) {
    console.error('Could not load application state.', error)
    respondError(response, 503, 'Application storage is temporarily unavailable.')
    return
  }

  const session = getSession(request)
  if (request.method === 'GET') {
    if (!session) {
      response.status(200).json({ authenticated: false, roster: publicRoster(state) })
      return
    }
    if (session.role === 'player' &&
        (session.athleteId === undefined || !hasStatsConsent(state, session.athleteId))) {
      respondError(response, 403, 'Player consent is required.')
      return
    }

    const payload = { ...state }
    if (session.role === 'player') {
      delete payload.coachPin
      delete payload.arrivals
      delete payload.departures
      delete payload.positionNeeds
      if (Array.isArray(payload.athletes)) {
        payload.athletes = payload.athletes.map(athlete =>
          isRecord(athlete) ? withoutPin(athlete) : athlete
        )
      }
      if (Array.isArray(payload.measurements) && session.athleteId !== undefined) {
        payload.measurements = redactOtherRastMeasurements(payload.measurements, session.athleteId)
      }
    }
    response.status(200).json({
      authenticated: true,
      role: session.role,
      athleteId: session.athleteId,
      payload
    })
    return
  }

  if (!session) {
    respondError(response, 401, 'Authentication required.')
    return
  }
  if (session.role === 'player' &&
      (session.athleteId === undefined || !hasStatsConsent(state, session.athleteId))) {
    respondError(response, 403, 'Player consent is required.')
    return
  }

  const body = readBody(request)
  if (!body || !isRecord(body.payload)) {
    respondError(response, 400, 'Invalid application state.')
    return
  }

  try {
    if (
      session.role === 'coach' &&
      (typeof body.payload.coachPin !== 'string' || body.payload.coachPin.trim().length < 8)
    ) {
      respondError(response, 400, 'Coach PIN must contain at least 8 characters.')
      return
    }
    const nextState = session.role === 'coach'
      ? {
          ...body.payload,
          updatedAt: new Date().toISOString(),
          coachPin: body.payload.coachPin.trim()
        }
      : mergePlayerPayload(state, body.payload, session.athleteId as number)
    await writeAppState(nextState)
    response.status(200).json({ ok: true })
  } catch (error) {
    console.error('Application state update was rejected.', error)
    respondError(response, 400, 'The requested changes are not allowed or invalid.')
  }
}
