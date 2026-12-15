import { createClient } from '@supabase/supabase-js'
import { createHmac, timingSafeEqual } from 'node:crypto'

export type AppPayload = Record<string, unknown>
export type SessionRole = 'coach' | 'player'

export type AppSession = {
  role: SessionRole
  athleteId?: number
  expiresAt: number
}

export type ApiRequest = {
  method?: string
  body?: unknown
  headers: Record<string, string | string[] | undefined>
  socket?: { remoteAddress?: string }
}

export type ApiResponse = {
  status(code: number): ApiResponse
  json(body: unknown): void
  setHeader(name: string, value: string | string[]): void
  end(): void
}

const SESSION_COOKIE_NAME = 'rudzik_session'
const SESSION_LIFETIME_SECONDS = 8 * 60 * 60
const APP_STATE_ID = 'rudzik_football'

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

export function redactOtherRastMeasurements(measurements: unknown[], athleteId: number): unknown[] {
  return measurements.map(measurement => {
    if (!isRecord(measurement) || measurement.athleteId === athleteId) return measurement
    const visibleMeasurement = { ...measurement }
    delete visibleMeasurement.rast
    return visibleMeasurement
  })
}

export function readBody(request: ApiRequest): Record<string, unknown> | null {
  if (isRecord(request.body)) return request.body
  if (typeof request.body !== 'string') return null

  try {
    const parsed: unknown = JSON.parse(request.body)
    return isRecord(parsed) ? parsed : null
  } catch {
    return null
  }
}

export function getAdminClient() {
  const url = process.env.SUPABASE_URL
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !serviceRoleKey) {
    throw new Error('Missing server-side Supabase environment variables.')
  }

  return createClient(url, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false }
  })
}

function getSessionSecret() {
  const secret = process.env.APP_SESSION_SECRET
  if (!secret || secret.length < 32) {
    throw new Error('APP_SESSION_SECRET must contain at least 32 characters.')
  }
  return secret
}

export async function readAppState(): Promise<AppPayload> {
  const { data, error } = await getAdminClient()
    .from('app_state')
    .select('payload')
    .eq('id', APP_STATE_ID)
    .maybeSingle()

  if (error) throw new Error(`Could not read app state: ${error.message}`)
  if (!data || !isRecord(data.payload)) {
    throw new Error('The application state row is missing or malformed.')
  }
  return data.payload
}

export async function writeAppState(payload: AppPayload): Promise<void> {
  const { error } = await getAdminClient()
    .from('app_state')
    .upsert({
      id: APP_STATE_ID,
      payload,
      updated_at: new Date().toISOString()
    })

  if (error) throw new Error(`Could not save app state: ${error.message}`)
}

function records(value: unknown, label: string): Record<string, unknown>[] {
  if (!Array.isArray(value) || !value.every(isRecord)) {
    throw new Error(`Invalid ${label} data.`)
  }
  return value
}

function recordsOrEmpty(value: unknown, label: string): Record<string, unknown>[] {
  return value === undefined || value === null ? [] : records(value, label)
}

function sameJson(left: unknown, right: unknown): boolean {
  return JSON.stringify(left) === JSON.stringify(right)
}

function withoutKeys(
  value: Record<string, unknown>,
  excludedKeys: string[]
): Record<string, unknown> {
  return Object.fromEntries(
    Object.entries(value).filter(([key]) => !excludedKeys.includes(key))
  )
}

function mergeOwnRecord(
  original: Record<string, unknown>,
  proposed: Record<string, unknown>,
  allowedKeys: string[],
  label: string
): Record<string, unknown> {
  if (!sameJson(withoutKeys(original, allowedKeys), withoutKeys(proposed, allowedKeys))) {
    throw new Error(`A player cannot edit unrelated ${label} fields.`)
  }

  const merged = { ...original }
  for (const key of allowedKeys) {
    if (Object.prototype.hasOwnProperty.call(proposed, key)) merged[key] = proposed[key]
    else delete merged[key]
  }
  return merged
}

function athleteIdOf(value: Record<string, unknown>): number | null {
  return typeof value.athleteId === 'number' && Number.isSafeInteger(value.athleteId)
    ? value.athleteId
    : null
}

function normalizedRating(value: unknown): number | undefined {
  if (value === null || value === undefined || String(value).trim() === '') return undefined
  const numeric = Number(value)
  return Number.isFinite(numeric)
    ? Math.min(10, Math.max(1, Math.round(numeric)))
    : undefined
}

function normalizedMatchStat(stat: Record<string, unknown>) {
  return {
    ...stat,
    goalBodyParts: Array.isArray(stat.goalBodyParts)
      ? stat.goalBodyParts.map(part =>
          part === 'head' || part === 'leftLeg' || part === 'rightLeg' ? part : null
        )
      : undefined,
    engagement: normalizedRating(stat.engagement),
    gameRating: normalizedRating(stat.gameRating),
    fatigue: normalizedRating(stat.fatigue),
    playerNote: typeof stat.playerNote === 'string'
      ? stat.playerNote.trim() || undefined
      : undefined
  }
}

function normalizedMatchDetails(match: Record<string, unknown>) {
  return {
    ...withoutKeys(match, ['playerStats', 'mvpVotes']),
    status: match.status ?? 'completed'
  }
}

function normalizedTrainingDetails(note: Record<string, unknown>) {
  return {
    ...withoutKeys(note, ['attendance']),
    status: note.status ?? 'completed'
  }
}

function mergePlayerAthletes(current: unknown, proposed: unknown, athleteId: number) {
  const originalAthletes = records(current, 'athlete')
  const proposedAthletes = records(proposed, 'athlete')
  if (originalAthletes.length !== proposedAthletes.length) {
    throw new Error('A player cannot add or remove athlete profiles.')
  }

  let actorFound = false
  const updated = originalAthletes.map((original, index) => {
    const proposedAthlete = proposedAthletes[index]
    if (original.id !== proposedAthlete.id) {
      throw new Error('A player cannot reorder or replace athlete profiles.')
    }

    const originalWithoutPin = withoutKeys(original, ['pin'])
    const proposedWithoutPin = withoutKeys(proposedAthlete, ['pin'])
    if (original.id !== athleteId) {
      if (!sameJson(originalWithoutPin, proposedWithoutPin)) {
        throw new Error('A player cannot edit another athlete profile.')
      }
      return original
    }

    actorFound = true
    const own = mergeOwnRecord(
      originalWithoutPin,
      proposedWithoutPin,
      ['name', 'shirtNumber'],
      'profile'
    )
    if (
      typeof own.name !== 'string' ||
      own.name.trim().length === 0 ||
      own.name.length > 80 ||
      (own.shirtNumber !== undefined &&
        (typeof own.shirtNumber !== 'number' ||
          !Number.isInteger(own.shirtNumber) ||
          own.shirtNumber < 0 ||
          own.shirtNumber > 99))
    ) {
      throw new Error('Invalid player profile.')
    }
    return { ...original, ...own }
  })
  if (!actorFound) throw new Error('The authenticated athlete no longer exists.')
  return updated
}

function mergePlayerMatches(current: unknown, proposed: unknown, athleteId: number) {
  const originalMatches = records(current, 'match')
  const proposedMatches = records(proposed, 'match')
  if (originalMatches.length !== proposedMatches.length) {
    throw new Error('A player cannot add or remove matches.')
  }

  return originalMatches.map((original, index) => {
    const proposedMatch = proposedMatches[index]
    if (
      original.id !== proposedMatch.id ||
      !sameJson(normalizedMatchDetails(original), normalizedMatchDetails(proposedMatch))
    ) {
      throw new Error('A player cannot edit match details.')
    }

    const originalStats = recordsOrEmpty(original.playerStats, 'match statistics')
    const proposedStats = recordsOrEmpty(proposedMatch.playerStats, 'match statistics')
    if (originalStats.length !== proposedStats.length) {
      throw new Error('A player cannot add or remove match statistics.')
    }

    const playerStats = originalStats.map((stat, statIndex) => {
      const proposedStat = proposedStats[statIndex]
      if (stat.athleteId !== proposedStat.athleteId) {
        throw new Error('A player cannot replace match statistics.')
      }
      if (stat.athleteId !== athleteId) {
        if (!sameJson(normalizedMatchStat(stat), normalizedMatchStat(proposedStat))) {
          throw new Error('A player cannot edit another athlete’s match statistics.')
        }
        return stat
      }
      const merged = mergeOwnRecord(
        normalizedMatchStat(stat),
        normalizedMatchStat(proposedStat),
        ['gameRating', 'engagement', 'fatigue', 'playerNote'],
        'match feedback'
      )
      for (const key of ['gameRating', 'engagement', 'fatigue']) {
        const value = merged[key]
        if (value !== undefined &&
            (typeof value !== 'number' || !Number.isInteger(value) || value < 1 || value > 10)) {
          throw new Error('Invalid match feedback rating.')
        }
      }
      if (merged.playerNote !== undefined &&
          (typeof merged.playerNote !== 'string' || merged.playerNote.length > 2000)) {
        throw new Error('Invalid match feedback note.')
      }
      const stored = { ...stat }
      for (const key of ['gameRating', 'engagement', 'fatigue', 'playerNote']) {
        if (Object.prototype.hasOwnProperty.call(merged, key)) stored[key] = merged[key]
        else delete stored[key]
      }
      return stored
    })

    const oldVotes = recordsOrEmpty(original.mvpVotes, 'MVP vote')
    const newVotes = recordsOrEmpty(proposedMatch.mvpVotes, 'MVP vote')
    const oldOtherVotes = oldVotes.filter(vote => athleteIdOf({
      athleteId: vote.voterAthleteId
    }) !== athleteId)
    const newOtherVotes = newVotes.filter(vote => athleteIdOf({
      athleteId: vote.voterAthleteId
    }) !== athleteId)
    if (!sameJson(oldOtherVotes, newOtherVotes)) {
      throw new Error('A player cannot edit another athlete’s MVP vote.')
    }

    const previousOwnVotes = oldVotes.filter(vote => vote.voterAthleteId === athleteId)
    const proposedOwnVotes = newVotes.filter(vote => vote.voterAthleteId === athleteId)
    if (
      previousOwnVotes.length > 1 ||
      proposedOwnVotes.length > 1 ||
      (previousOwnVotes.length > 0 && proposedOwnVotes.length !== 1)
    ) {
      throw new Error('Invalid player MVP vote.')
    }
    if (proposedOwnVotes.length === 1) {
      const vote = proposedOwnVotes[0]
      const previousVote = previousOwnVotes[0]
      const previousChangeCount = previousVote?.changeCount ?? 0
      const changeCount = vote.changeCount ?? 0
      const allowedVoteFields = new Set([
        'voterAthleteId',
        'candidateAthleteId',
        'changeCount'
      ])
      const isEligibleVoter = originalStats.some(stat => stat.athleteId === athleteId)
      const isValidCandidate = originalStats.some(
        stat => stat.athleteId === vote.candidateAthleteId
      )
      const changedCandidate = previousVote &&
        previousVote.candidateAthleteId !== vote.candidateAthleteId
      if (
        Object.keys(vote).some(key => !allowedVoteFields.has(key)) ||
        vote.voterAthleteId !== athleteId ||
        !Number.isSafeInteger(vote.candidateAthleteId) ||
        !isEligibleVoter ||
        !isValidCandidate ||
        original.status === 'planned' ||
        !Number.isInteger(changeCount) ||
        changeCount < 0 ||
        changeCount > 1 ||
        (previousVote
          ? changedCandidate
            ? previousChangeCount !== 0 || changeCount !== 1
            : changeCount !== previousChangeCount
          : changeCount !== 0)
      ) {
        throw new Error('Invalid player MVP vote.')
      }
    }

    const merged = { ...original, playerStats }
    if (original.mvpVotes !== undefined || proposedOwnVotes.length > 0) {
      merged.mvpVotes = [...oldOtherVotes, ...proposedOwnVotes]
    }
    return merged
  })
}

function mergePlayerMeasurements(current: unknown, proposed: unknown, athleteId: number, payload: AppPayload) {
  const originalMeasurements = recordsOrEmpty(current, 'measurement')
  const proposedMeasurements = records(proposed, 'measurement')
  const existingIds = new Set(originalMeasurements.map(item => item.id))
  const proposedIds = new Set(proposedMeasurements.map(item => item.id))
  if (existingIds.size !== originalMeasurements.length || proposedIds.size !== proposedMeasurements.length) {
    throw new Error('Measurement identifiers must be unique.')
  }

  for (const original of originalMeasurements) {
    const matching = proposedMeasurements.find(item => item.id === original.id)
    const redactedOtherMeasurement = matching &&
      athleteIdOf(original) !== athleteId &&
      !Object.prototype.hasOwnProperty.call(matching, 'rast') &&
      sameJson(withoutKeys(original, ['rast']), matching)
    if (!matching || (!sameJson(original, matching) && !redactedOtherMeasurement)) {
      throw new Error('A player cannot edit or remove existing measurements.')
    }
  }

  const tests = records(payload.tests, 'test')
  const added = proposedMeasurements.filter(item => !existingIds.has(item.id))
  for (const measurement of added) {
    const test = tests.find(item => item.id === measurement.testId)
    if (
      athleteIdOf(measurement) !== athleteId ||
      measurement.enteredByPlayer !== true ||
      test?.allowPlayerEntry !== true ||
      Object.prototype.hasOwnProperty.call(measurement, 'rast')
    ) {
      throw new Error('A player can only add their own permitted test results.')
    }
    const attemptsValid = (value: unknown) =>
      Array.isArray(value) &&
      value.length <= 20 &&
      value.every(item =>
        typeof item === 'number' && Number.isFinite(item) && item > 0 && item <= 10000
      )
    if (
      typeof measurement.id !== 'number' ||
      !Number.isSafeInteger(measurement.id) ||
      typeof measurement.testId !== 'number' ||
      typeof measurement.date !== 'string' ||
      Number.isNaN(Date.parse(measurement.date)) ||
      !attemptsValid(measurement.attempts) ||
      !attemptsValid(measurement.leftAttempts) ||
      !attemptsValid(measurement.rightAttempts)
    ) {
      throw new Error('Invalid test measurement.')
    }
  }
  return [...originalMeasurements, ...added]
}

function mergePlayerChallenges(current: unknown, proposed: unknown, athleteId: number) {
  const originalChallenges = records(current, 'challenge')
  const proposedChallenges = records(proposed, 'challenge')
  if (originalChallenges.length !== proposedChallenges.length) {
    throw new Error('A player cannot add or remove challenges.')
  }

  return originalChallenges.map((original, index) => {
    const proposedChallenge = proposedChallenges[index]
    if (
      original.id !== proposedChallenge.id ||
      !sameJson(
        withoutKeys(original, ['entries']),
        withoutKeys(proposedChallenge, ['entries'])
      )
    ) {
      throw new Error('A player cannot edit challenge settings.')
    }

    const oldEntries = recordsOrEmpty(original.entries, 'challenge entry')
    const newEntries = recordsOrEmpty(proposedChallenge.entries, 'challenge entry')
    const oldOthers = oldEntries.filter(entry => athleteIdOf(entry) !== athleteId)
    const newOthers = newEntries.filter(entry => athleteIdOf(entry) !== athleteId)
    if (!sameJson(oldOthers, newOthers)) {
      throw new Error('A player cannot edit another athlete’s challenge entry.')
    }

    const ownEntries = newEntries.filter(entry => athleteIdOf(entry) === athleteId)
    if (ownEntries.length > 1 || (ownEntries.length > 0 && original.active !== true)) {
      throw new Error('A player can only submit one entry to an active challenge.')
    }
    if (ownEntries.length === 1) {
      const entry = ownEntries[0]
      const allowedEntryFields = new Set([
        'athleteId',
        'value',
        'completed',
        'proofImage',
        'note',
        'submittedAt'
      ])
      if (
        Object.keys(entry).some(key => !allowedEntryFields.has(key)) ||
        typeof entry.completed !== 'boolean' ||
        (entry.value !== undefined &&
          (typeof entry.value !== 'number' || !Number.isFinite(entry.value))) ||
        (entry.note !== undefined &&
          (typeof entry.note !== 'string' || entry.note.length > 2000)) ||
        (entry.proofImage !== undefined &&
          (typeof entry.proofImage !== 'string' || entry.proofImage.length > 8_000_000)) ||
        (entry.submittedAt !== undefined &&
          (typeof entry.submittedAt !== 'string' || entry.submittedAt.length > 64))
      ) {
        throw new Error('Invalid challenge entry.')
      }
    }
    return { ...original, entries: [...oldOthers, ...ownEntries] }
  })
}

function mergePlayerSeasonGoals(current: unknown, proposed: unknown, athleteId: number) {
  const originalGoals = recordsOrEmpty(current, 'season goal')
  const proposedGoals = records(proposed, 'season goal')
  const oldOthers = originalGoals.filter(goal => athleteIdOf(goal) !== athleteId)
  const newOthers = proposedGoals.filter(goal => athleteIdOf(goal) !== athleteId)
  if (!sameJson(oldOthers, newOthers)) {
    throw new Error('A player cannot edit another athlete’s season goals.')
  }

  const ownGoals = proposedGoals.filter(goal => athleteIdOf(goal) === athleteId)
  if (ownGoals.length > 1) throw new Error('A player can only have one season goal record.')
  const allowedMetrics = ['goals', 'assists', 'matches', 'minutes', 'wins', 'cleanSheets']
  for (const goal of ownGoals) {
    for (const [key, value] of Object.entries(goal)) {
      if (key === 'athleteId') continue
      if (!allowedMetrics.includes(key) || typeof value !== 'number' || !Number.isFinite(value) || value < 0) {
        throw new Error('Invalid season goal.')
      }
    }
  }
  return [...oldOthers, ...ownGoals]
}

function mergePlayerTrainingNotes(current: unknown, proposed: unknown, athleteId: number) {
  const originalNotes = recordsOrEmpty(current, 'training note')
  const proposedNotes = records(proposed, 'training note')
  if (originalNotes.length !== proposedNotes.length) {
    throw new Error('A player cannot add or remove training sessions.')
  }

  const allowedAttendanceFields = [
    'present',
    'playerDeclared',
    'playerSelfEngagement',
    'playerSelfNote'
  ]

  return originalNotes.map((original, index) => {
    const proposedNote = proposedNotes[index]
    if (
      original.id !== proposedNote.id ||
      !sameJson(normalizedTrainingDetails(original), normalizedTrainingDetails(proposedNote))
    ) {
      throw new Error('A player cannot edit training session details.')
    }

    const oldAttendance = recordsOrEmpty(original.attendance, 'training attendance')
    const newAttendance = recordsOrEmpty(proposedNote.attendance, 'training attendance')
    const oldOthers = oldAttendance.filter(entry => athleteIdOf(entry) !== athleteId)
    const newOthers = newAttendance.filter(entry => athleteIdOf(entry) !== athleteId)
    const oldOtherIds = new Set(oldOthers.map(entry => entry.athleteId))
    for (const entry of newOthers) {
      if (!oldOtherIds.has(entry.athleteId) && !(entry.present === false && Object.keys(entry).every(
        key => key === 'athleteId' || key === 'present'
      ))) {
        throw new Error('A player cannot add attendance for another athlete.')
      }
    }
    const normalizedNewOthers = newOthers.filter(entry => oldOtherIds.has(entry.athleteId))
    if (!sameJson(oldOthers, normalizedNewOthers)) {
      throw new Error('A player cannot edit another athlete’s attendance.')
    }

    const ownEntries = newAttendance.filter(entry => athleteIdOf(entry) === athleteId)
    if (ownEntries.length > 1) throw new Error('Duplicate player attendance entry.')
    if (ownEntries.length === 1) {
      const oldOwn = oldAttendance.find(entry => athleteIdOf(entry) === athleteId)
      const own = ownEntries[0]
      const allowedOwnFields = new Set([
        'athleteId',
        'present',
        'playerDeclared',
        'playerSelfEngagement',
        'playerSelfNote',
        'late',
        'winner',
        'coachEngagement'
      ])
      if (
        Object.keys(own).some(key => !allowedOwnFields.has(key)) ||
        typeof own.present !== 'boolean' ||
        (own.playerDeclared !== undefined && own.playerDeclared !== 'yes' && own.playerDeclared !== 'no') ||
        (own.playerSelfEngagement !== undefined &&
          (typeof own.playerSelfEngagement !== 'number' ||
            !Number.isInteger(own.playerSelfEngagement) ||
            own.playerSelfEngagement < 1 ||
            own.playerSelfEngagement > 10)) ||
        (own.playerSelfNote !== undefined &&
          (typeof own.playerSelfNote !== 'string' || own.playerSelfNote.length > 2000))
      ) {
        throw new Error('Invalid player training feedback.')
      }
      let mergedOwn: Record<string, unknown>
      if (oldOwn) {
        const proposedOwn = { ...own }
        for (const key of ['late', 'winner', 'coachEngagement']) {
          if (Object.prototype.hasOwnProperty.call(oldOwn, key)) {
            proposedOwn[key] = oldOwn[key]
          } else {
            delete proposedOwn[key]
          }
        }
        mergedOwn = mergeOwnRecord(
          oldOwn,
          proposedOwn,
          allowedAttendanceFields,
          'training attendance'
        )
      } else {
        mergedOwn = {
          athleteId,
          ...withoutKeys(own, ['late', 'winner', 'coachEngagement'])
        }
      }
      return {
        ...original,
        attendance: [...oldOthers, ...ownEntries.map(() => mergedOwn)]
      }
    }

    if (oldAttendance.length !== newAttendance.length) {
      throw new Error('A player cannot remove attendance entries.')
    }
    return original
  })
}

export function mergePlayerPayload(
  current: AppPayload,
  proposed: Record<string, unknown>,
  athleteId: number
): AppPayload {
  const mutableFields = new Set([
    'athletes',
    'matches',
    'measurements',
    'challenges',
    'seasonGoals',
    'trainingNotes'
  ])
  for (const key of new Set([...Object.keys(current), ...Object.keys(proposed)])) {
    if (key === 'coachPin' || key === 'updatedAt' || key === 'version') continue
    if ((key === 'arrivals' || key === 'departures' || key === 'positionNeeds') &&
        !Object.prototype.hasOwnProperty.call(proposed, key)) continue
    if (!mutableFields.has(key) && !sameJson(current[key], proposed[key])) {
      throw new Error(`Players cannot modify ${key}.`)
    }
  }

  return {
    ...current,
    updatedAt: new Date().toISOString(),
    athletes: mergePlayerAthletes(
      recordsOrEmpty(current.athletes, 'athlete'),
      recordsOrEmpty(proposed.athletes, 'athlete'),
      athleteId
    ),
    matches: mergePlayerMatches(
      recordsOrEmpty(current.matches, 'match'),
      recordsOrEmpty(proposed.matches, 'match'),
      athleteId
    ),
    measurements: mergePlayerMeasurements(
      recordsOrEmpty(current.measurements, 'measurement'),
      recordsOrEmpty(proposed.measurements, 'measurement'),
      athleteId,
      current
    ),
    challenges: mergePlayerChallenges(
      recordsOrEmpty(current.challenges, 'challenge'),
      recordsOrEmpty(proposed.challenges, 'challenge'),
      athleteId
    ),
    seasonGoals: mergePlayerSeasonGoals(
      recordsOrEmpty(current.seasonGoals, 'season goal'),
      recordsOrEmpty(proposed.seasonGoals, 'season goal'),
      athleteId
    ),
    trainingNotes: mergePlayerTrainingNotes(
      recordsOrEmpty(current.trainingNotes, 'training note'),
      recordsOrEmpty(proposed.trainingNotes, 'training note'),
      athleteId
    )
  }
}

function hmac(value: string) {
  return createHmac('sha256', getSessionSecret()).update(value).digest('base64url')
}

export function setSessionCookie(response: ApiResponse, session: AppSession) {
  const payload = Buffer.from(JSON.stringify(session)).toString('base64url')
  const signature = hmac(payload)
  const isProduction = process.env.NODE_ENV === 'production' || process.env.VERCEL === '1'
  response.setHeader(
    'Set-Cookie',
    `${SESSION_COOKIE_NAME}=${payload}.${signature}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${SESSION_LIFETIME_SECONDS}${isProduction ? '; Secure' : ''}`
  )
}

export function clearSessionCookie(response: ApiResponse) {
  response.setHeader(
    'Set-Cookie',
    `${SESSION_COOKIE_NAME}=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0${process.env.NODE_ENV === 'production' || process.env.VERCEL === '1' ? '; Secure' : ''}`
  )
}

export function getSession(request: ApiRequest): AppSession | null {
  const cookieHeader = request.headers.cookie
  if (typeof cookieHeader !== 'string') return null

  const cookie = cookieHeader
    .split(';')
    .map(part => part.trim())
    .find(part => part.startsWith(`${SESSION_COOKIE_NAME}=`))
  const token = cookie?.slice(SESSION_COOKIE_NAME.length + 1)
  if (!token) return null

  const separator = token.lastIndexOf('.')
  if (separator <= 0) return null
  const encodedPayload = token.slice(0, separator)
  const signature = token.slice(separator + 1)

  try {
    const expectedSignature = hmac(encodedPayload)
    const received = Buffer.from(signature)
    const expected = Buffer.from(expectedSignature)
    if (received.length !== expected.length || !timingSafeEqual(received, expected)) {
      return null
    }

    const parsed: unknown = JSON.parse(
      Buffer.from(encodedPayload, 'base64url').toString('utf8')
    )
    if (!isRecord(parsed)) return null
    if (parsed.role !== 'coach' && parsed.role !== 'player') return null
    if (typeof parsed.expiresAt !== 'number' || parsed.expiresAt <= Date.now()) return null
    if (
      parsed.role === 'player' &&
      (typeof parsed.athleteId !== 'number' || !Number.isSafeInteger(parsed.athleteId))
    ) {
      return null
    }

    return {
      role: parsed.role,
      athleteId: parsed.role === 'player' ? parsed.athleteId as number : undefined,
      expiresAt: parsed.expiresAt
    }
  } catch {
    return null
  }
}

export function createSession(role: SessionRole, athleteId?: number): AppSession {
  return {
    role,
    athleteId: role === 'player' ? athleteId : undefined,
    expiresAt: Date.now() + SESSION_LIFETIME_SECONDS * 1000
  }
}

export function isSameOriginRequest(request: ApiRequest): boolean {
  const origin = request.headers.origin
  if (typeof origin !== 'string') return true

  const forwardedHost = request.headers['x-forwarded-host']
  const host = Array.isArray(forwardedHost)
    ? forwardedHost[0]
    : forwardedHost ?? request.headers.host
  if (typeof host !== 'string') return false

  try {
    return new URL(origin).host === host.split(',')[0].trim()
  } catch {
    return false
  }
}

export async function allowLoginAttempt(request: ApiRequest, account: string): Promise<boolean> {
  const forwardedFor = request.headers['x-forwarded-for']
  const address = Array.isArray(forwardedFor)
    ? forwardedFor[forwardedFor.length - 1]
    : typeof forwardedFor === 'string'
      ? forwardedFor.split(',').pop()?.trim() ?? 'unknown'
      : request.socket?.remoteAddress ?? 'unknown'
  const secret = getSessionSecret()
  const buckets = [
    {
      id: createHmac('sha256', secret).update(`ip:${address}`).digest('hex'),
      limit: 30
    },
    {
      id: createHmac('sha256', secret).update(`account:${account}`).digest('hex'),
      limit: 20
    }
  ]
  const client = getAdminClient()
  for (const bucket of buckets) {
    const { data, error } = await client.rpc('consume_auth_attempt', {
      p_bucket: bucket.id,
      p_limit: bucket.limit,
      p_window_seconds: 900
    })
    if (error) throw new Error(`Could not check login rate limit: ${error.message}`)
    if (data !== true) return false
  }
  return true
}

export function safeStringEqual(candidate: string, expected: string): boolean {
  const candidateBytes = Buffer.from(candidate)
  const expectedBytes = Buffer.from(expected)
  return candidateBytes.length === expectedBytes.length &&
    timingSafeEqual(candidateBytes, expectedBytes)
}

export function sendMethodNotAllowed(response: ApiResponse, allowed: string) {
  response.setHeader('Allow', allowed)
  response.status(405).json({ error: 'Method not allowed.' })
}

export function setNoStore(response: ApiResponse) {
  response.setHeader('Cache-Control', 'private, no-store, max-age=0')
}
