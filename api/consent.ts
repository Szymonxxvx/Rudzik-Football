import {
  ApiRequest,
  ApiResponse,
  getSession,
  isRecord,
  isSameOriginRequest,
  readBody,
  readAppState,
  sendMethodNotAllowed,
  setNoStore,
  writeAppState
} from '../server/security.js'
import { nextStateUpdatedAt } from '../server/state-version.js'

function respondError(response: ApiResponse, status: number, message: string) {
  response.status(status).json({ error: message })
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
  if (body?.accepted !== true) {
    respondError(response, 400, 'Explicit consent confirmation is required.')
    return
  }

  const session = getSession(request)
  if (!session || session.role !== 'player' || session.athleteId === undefined) {
    respondError(response, 401, 'Player authentication required.')
    return
  }

  try {
    const state = await readAppState()
    if (!Array.isArray(state.athletes)) {
      respondError(response, 404, 'Player profile not found.')
      return
    }
    const existingAthlete = state.athletes.find(
      athlete => isRecord(athlete) && athlete.id === session.athleteId
    )
    if (!isRecord(existingAthlete) || existingAthlete.inactive === true) {
      respondError(response, 404, 'Player profile not found.')
      return
    }
    if (
      typeof existingAthlete.statsConsentAcceptedAt === 'string' &&
      !Number.isNaN(Date.parse(existingAthlete.statsConsentAcceptedAt))
    ) {
      response.status(200).json({
        ok: true,
        statsConsentAcceptedAt: existingAthlete.statsConsentAcceptedAt
      })
      return
    }

    let updated = false
    const acceptedAt = new Date().toISOString()
    const athletes = state.athletes.map(athlete => {
      if (!isRecord(athlete) || athlete.id !== session.athleteId) return athlete
      updated = true
      return { ...athlete, statsConsentAcceptedAt: acceptedAt }
    })
    if (!updated) {
      respondError(response, 404, 'Player profile not found.')
      return
    }
    await writeAppState({
      ...state,
      athletes,
      updatedAt: nextStateUpdatedAt(state.updatedAt)
    })
    response.status(200).json({ ok: true, statsConsentAcceptedAt: acceptedAt })
  } catch (error) {
    console.error('Could not save player consent.', error)
    respondError(response, 503, 'Could not save consent. Please try again.')
  }
}
