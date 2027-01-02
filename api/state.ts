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
import { preparePlayerChallenges } from '../server/player-challenges.js'
import { redactHiddenMatchLineups, restoreHiddenMatchLineups, validMatchTactics } from '../server/player-matches.js'
import { nextStateUpdatedAt } from '../server/state-version.js'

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

function redactOtherTestComments(measurements: unknown[], athleteId: number) {
  return measurements.map(measurement => {
    if (!isRecord(measurement) || measurement.athleteId === athleteId) return measurement
    const visible = { ...measurement }
    delete visible.playerComment
    delete visible.playerCommentUpdatedAt
    return visible
  })
}

function restoreOtherTestComments(current: unknown, proposed: unknown, athleteId: number) {
  if (!Array.isArray(current) || !Array.isArray(proposed)) return proposed
  return proposed.map(measurement => {
    if (!isRecord(measurement) || measurement.athleteId === athleteId) return measurement
    if ('playerComment' in measurement || 'playerCommentUpdatedAt' in measurement) {
      throw new Error('A player cannot edit another player’s test comment.')
    }
    const original = current.find(item => isRecord(item) && item.id === measurement.id)
    if (!isRecord(original)) return measurement
    return {
      ...measurement,
      ...(Object.hasOwn(original, 'playerComment') ? { playerComment: original.playerComment } : {}),
      ...(Object.hasOwn(original, 'playerCommentUpdatedAt') ? { playerCommentUpdatedAt: original.playerCommentUpdatedAt } : {})
    }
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
      delete payload.feedbackRead
      if (Array.isArray(payload.matches)) {
        payload.matches = redactHiddenMatchLineups(payload.matches)
      }
      if (Array.isArray(payload.athletes)) {
        payload.athletes = payload.athletes.map(athlete =>
          isRecord(athlete) ? withoutPin(athlete) : athlete
        )
      }
      if (Array.isArray(payload.measurements) && session.athleteId !== undefined) {
        payload.measurements = redactOtherTestComments(
          redactOtherRastMeasurements(payload.measurements, session.athleteId),
          session.athleteId
        )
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

  if (Object.hasOwn(body, 'expectedUpdatedAt')) {
    const expected = body.expectedUpdatedAt
    if (expected !== null && typeof expected !== 'string') {
      respondError(response, 400, 'Invalid application state version.')
      return
    }
    const actual = typeof state.updatedAt === 'string' ? state.updatedAt : null
    if (expected !== actual) {
      respondError(response, 409, 'Dane zmieniły się w innej sesji. Odśwież dane przed ponownym zapisem.')
      return
    }
  }

  try {
    if (
      session.role === 'coach' &&
      (typeof body.payload.coachPin !== 'string' || body.payload.coachPin.trim().length < 8)
    ) {
      respondError(response, 400, 'Coach PIN must contain at least 8 characters.')
      return
    }
    if (session.role === 'coach' && Array.isArray(body.payload.matches) &&
        body.payload.matches.some(match => isRecord(match) && match.description !== undefined &&
          (typeof match.description !== 'string' || match.description.length > 2000))) {
      respondError(response, 400, 'Invalid match description.')
      return
    }
    if (session.role === 'coach' && Array.isArray(body.payload.matches) &&
        body.payload.matches.some(match => isRecord(match) && !validMatchTactics(match))) {
      respondError(response, 400, 'Invalid match tactics.')
      return
    }
    if (session.role === 'coach' && Array.isArray(body.payload.tests) &&
        body.payload.tests.some(test => isRecord(test) && test.description !== undefined &&
          (typeof test.description !== 'string' || test.description.length > 2000))) {
      respondError(response, 400, 'Invalid test description.')
      return
    }
    if (session.role === 'player' && Array.isArray(body.payload.measurements)) {
      const currentMeasurements = Array.isArray(state.measurements) ? state.measurements : []
      if (body.payload.measurements.some(measurement => isRecord(measurement) &&
          !currentMeasurements.some(item => isRecord(item) && item.id === measurement.id) &&
          ('playerComment' in measurement || 'playerCommentUpdatedAt' in measurement))) {
        respondError(response, 400, 'Test comments must be submitted separately.')
        return
      }
    }
    const playerChallenges = session.role === 'player'
      ? preparePlayerChallenges(state.challenges, body.payload.challenges, session.athleteId as number)
      : undefined
    let nextState: Record<string, unknown>
    if (session.role === 'coach') {
      const coachPin = body.payload.coachPin
      if (typeof coachPin !== 'string') throw new Error('Invalid coach PIN.')
      nextState = {
          ...body.payload,
          updatedAt: new Date().toISOString(),
          coachPin: coachPin.trim()
        }
    } else {
      nextState = mergePlayerPayload({ ...state, challenges: playerChallenges?.current }, {
          ...body.payload,
          challenges: playerChallenges?.proposed,
          matches: restoreHiddenMatchLineups(state.matches, body.payload.matches),
          ...(Object.hasOwn(state, 'feedbackRead') ? { feedbackRead: state.feedbackRead } : {}),
          measurements: restoreOtherTestComments(state.measurements, body.payload.measurements, session.athleteId as number)
        }, session.athleteId as number)
    }
    if (session.role === 'player' && playerChallenges) {
      nextState.challenges = playerChallenges.restore(nextState.challenges)
    }
    nextState.updatedAt = nextStateUpdatedAt(state.updatedAt)
    await writeAppState(nextState)
    response.status(200).json({ ok: true, updatedAt: nextState.updatedAt })
  } catch (error) {
    console.error('Application state update was rejected.', error)
    respondError(response, 400, 'The requested changes are not allowed or invalid.')
  }
}
