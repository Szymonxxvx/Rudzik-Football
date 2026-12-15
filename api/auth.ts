import {
  allowLoginAttempt,
  ApiRequest,
  ApiResponse,
  clearSessionCookie,
  createSession,
  isRecord,
  isSameOriginRequest,
  readAppState,
  readBody,
  safeStringEqual,
  sendMethodNotAllowed,
  setNoStore,
  setSessionCookie
} from '../server/security.js'

function respondError(response: ApiResponse, status: number, message: string) {
  response.status(status).json({ error: message })
}

function findAthlete(payload: Record<string, unknown>, athleteId: number) {
  if (!Array.isArray(payload.athletes)) return null
  const athlete = payload.athletes.find(
    item => isRecord(item) && item.id === athleteId
  )
  return isRecord(athlete) ? athlete : null
}

export default async function handler(request: ApiRequest, response: ApiResponse) {
  setNoStore(response)
  if (request.method !== 'POST') {
    sendMethodNotAllowed(response, 'POST')
    return
  }
  if (!isSameOriginRequest(request)) {
    respondError(response, 403, 'Request origin is not allowed.')
    return
  }

  const body = readBody(request)
  if (!body) {
    respondError(response, 400, 'Invalid request body.')
    return
  }

  if (body.action === 'logout') {
    clearSessionCookie(response)
    response.status(200).json({ ok: true })
    return
  }
  if (body.action !== 'login') {
    respondError(response, 400, 'Unsupported authentication action.')
    return
  }

  let state
  try {
    const account = body.role === 'player'
      ? `player:${String(body.athleteId)}`
      : 'coach'
    if (!(await allowLoginAttempt(request, account))) {
      respondError(response, 429, 'Too many login attempts. Try again later.')
      return
    }
    state = await readAppState()
  } catch (error) {
    console.error('Authentication service is unavailable.', error)
    respondError(response, 503, 'Authentication service is temporarily unavailable.')
    return
  }

  const pin = typeof body.pin === 'string' ? body.pin.trim() : ''
  if (!pin || pin.length > 64) {
    respondError(response, 401, 'Invalid PIN.')
    return
  }

  if (body.role === 'coach') {
    const savedPin = typeof state.coachPin === 'string' ? state.coachPin.trim() : ''
    if (savedPin.length < 8) {
      respondError(response, 503, 'Coach PIN must be updated to at least 8 characters.')
      return
    }
    if (!safeStringEqual(pin, savedPin)) {
      respondError(response, 401, 'Invalid PIN.')
      return
    }
    setSessionCookie(response, createSession('coach'))
    response.status(200).json({ ok: true, role: 'coach' })
    return
  }

  if (body.role !== 'player' || typeof body.athleteId !== 'number' ||
      !Number.isSafeInteger(body.athleteId)) {
    respondError(response, 400, 'Invalid login details.')
    return
  }

  const athlete = findAthlete(state, body.athleteId)
  const savedPin = typeof athlete?.pin === 'string' ? athlete.pin.trim() : ''
  if (!athlete || athlete.inactive === true || !savedPin || !safeStringEqual(pin, savedPin)) {
    respondError(response, 401, 'Invalid PIN.')
    return
  }

  const acceptedAt = typeof athlete.statsConsentAcceptedAt === 'string' &&
    athlete.statsConsentAcceptedAt.length <= 64 &&
    !Number.isNaN(Date.parse(athlete.statsConsentAcceptedAt))
    ? athlete.statsConsentAcceptedAt
    : undefined
  setSessionCookie(response, createSession('player', body.athleteId))
  response.status(200).json({
    ok: true,
    role: 'player',
    athleteId: body.athleteId,
    statsConsentAcceptedAt: acceptedAt ?? null
  })
}
