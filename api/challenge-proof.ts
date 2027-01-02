import { randomUUID } from 'node:crypto'
import {
  distanceUnitInKilometers,
  isChallengeDistanceEntry,
  reviewChallengeDistanceRun
} from '../src/challenge-progress.js'
import {
  getAdminClient,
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

const BUCKET = 'challenge-proofs'
const ALLOWED_MIME_TYPES = [
  'image/avif',
  'image/gif',
  'image/heic',
  'image/heif',
  'image/jpeg',
  'image/png',
  'image/webp'
]
const PROOF_PATH = /^\d+\/\d+\/[0-9a-f-]{36}\.(?:avif|gif|heic|heif|jpeg|jpg|png|webp)$/i
const RUN_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
const DATA_URL = /^data:(image\/(?:avif|gif|heic|heif|jpeg|png|webp));base64,([A-Za-z0-9+/]+={0,2})$/i

async function ensureProofBucket(storage: ReturnType<typeof getAdminClient>['storage']) {
  const { data: buckets, error: listError } = await storage.listBuckets()
  if (listError) throw listError
  const existing = buckets.find(bucket => bucket.id === BUCKET)
  if (existing) {
    const { error } = await storage.updateBucket(BUCKET, {
      public: false,
      fileSizeLimit: null,
      allowedMimeTypes: ALLOWED_MIME_TYPES
    })
    if (error) throw error
    return
  }
  const { error: createError } = await storage.createBucket(BUCKET, {
    public: false,
    fileSizeLimit: null,
    allowedMimeTypes: ALLOWED_MIME_TYPES
  })
  if (!createError) return
  const { data: refreshedBuckets, error: refreshError } = await storage.listBuckets()
  if (refreshError || !refreshedBuckets.some(bucket => bucket.id === BUCKET)) {
    throw createError
  }
}

export const config = {
  api: {
    bodyParser: { sizeLimit: '10mb' }
  }
}

function respondError(response: ApiResponse, status: number, message: string) {
  response.status(status).json({ error: message })
}

function validDate(value: unknown): value is string {
  return typeof value === 'string' && !Number.isNaN(Date.parse(value))
}

function validDateOnly(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const parsed = new Date(`${value}T00:00:00Z`)
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value
}

function bonus(value: unknown) {
  return typeof value === 'number' && Number.isFinite(value)
    ? Math.max(0, Math.min(10, Math.round(value)))
    : 0
}

function getCurrentChallengeDate(date = new Date()) {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Europe/Warsaw',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).format(date)
}

function recalculateChallengeFormBonuses(
  weeklyRatings: unknown[],
  challenges: Record<string, unknown>[]
) {
  const awards = challenges.flatMap(challenge => {
    if (!Array.isArray(challenge.entries)) return []
    return challenge.entries.flatMap(entry => {
      if (!isRecord(entry) || entry.completed !== true || entry.status !== 'approved') return []
      const points = bonus(entry.awardedPoints)
      if (!points) return []
      if (typeof entry.reviewedAt !== 'string' || !Number.isFinite(Date.parse(entry.reviewedAt))) {
        throw new Error('Invalid challenge review date.')
      }
      return [{ athleteId: entry.athleteId, date: getCurrentChallengeDate(new Date(entry.reviewedAt)), points }]
    })
  })

  return weeklyRatings.map(week => {
    if (!isRecord(week) || typeof week.weekStart !== 'string' ||
        typeof week.weekEnd !== 'string' || !Array.isArray(week.entries)) {
      throw new Error('Invalid weekly rating data.')
    }
    const { weekStart, weekEnd } = week
    let changed = false
    const entries = week.entries.map(entry => {
      if (!isRecord(entry) || typeof entry.finalRating !== 'number' || !Number.isFinite(entry.finalRating)) {
        throw new Error('Invalid player rating data.')
      }
      const points = awards
        .filter(award => award.athleteId === entry.athleteId &&
          award.date >= weekStart && award.date <= weekEnd)
        .reduce((sum, award) => sum + award.points, 0)
      const previousBonus = typeof entry.challengeFormBonus === 'number' ? entry.challengeFormBonus : 0
      if (points === previousBonus) return entry

      changed = true
      const baseRating = typeof entry.challengeFormBaseRating === 'number'
        ? entry.challengeFormBaseRating
        : entry.finalRating
      const baseDisplayRating = typeof entry.challengeFormBaseDisplayRating === 'number'
        ? entry.challengeFormBaseDisplayRating
        : entry.displayRating
      const rest = { ...entry }
      delete rest.challengeFormBonus
      delete rest.challengeFormBaseRating
      delete rest.challengeFormBaseDisplayRating
      const adjusted = (value: number) => points
        ? Math.round(Math.max(0, Math.min(100, value + points)))
        : value
      return {
        ...rest,
        finalRating: adjusted(baseRating),
        ...(typeof baseDisplayRating === 'number' ? { displayRating: adjusted(baseDisplayRating) } : {}),
        ...(points ? {
          challengeFormBonus: points,
          challengeFormBaseRating: baseRating,
          ...(typeof baseDisplayRating === 'number' ? { challengeFormBaseDisplayRating: baseDisplayRating } : {})
        } : {})
      }
    })
    if (!changed) return week
    const groupAverage = entries.length
      ? Math.round(entries.reduce<number>((sum, entry) => {
          const rating = typeof entry.displayRating === 'number' ? entry.displayRating : entry.finalRating
          if (typeof rating !== 'number' || !Number.isFinite(rating)) {
            throw new Error('Invalid player display rating.')
          }
          return sum + rating
        }, 0) / entries.length)
      : week.groupAverage
    return { ...week, entries, groupAverage }
  })
}

export default async function handler(request: ApiRequest, response: ApiResponse) {
  setNoStore(response)
  if (request.method !== 'POST') {
    sendMethodNotAllowed(response, 'POST')
    return
  }
  if (!isSameOriginRequest(request)) {
    respondError(response, 403, 'Niedozwolone źródło żądania.')
    return
  }
  const session = getSession(request)
  if (!session) {
    respondError(response, 401, 'Wymagane logowanie.')
    return
  }
  const body = readBody(request)
  if (!body || typeof body.action !== 'string') {
    respondError(response, 400, 'Nieprawidłowe żądanie.')
    return
  }

  try {
    const state = await readAppState()
    const challenges = Array.isArray(state.challenges) ? state.challenges.filter(isRecord) : []
    const db = getAdminClient()

    if (body.action === 'upload') {
      if (session.role !== 'player' || !Number.isSafeInteger(body.challengeId)) {
        respondError(response, 403, 'Zawodnik musi być zalogowany, aby wysłać zdjęcie.')
        return
      }
      const roster = Array.isArray(state.athletes) ? state.athletes.filter(isRecord) : []
      const athlete = roster.find(item => item.id === session.athleteId && item.inactive !== true)
      if (!athlete || !validDate(athlete.statsConsentAcceptedAt)) {
        respondError(response, 403, 'Sesja zawodnika jest nieaktywna.')
        return
      }
      const challenge = challenges.find(item =>
        item.id === body.challengeId &&
        item.active === true &&
        typeof item.endDate === 'string' &&
        item.endDate >= getCurrentChallengeDate()
      )
      if (!challenge || !Array.isArray(challenge.entries)) {
        respondError(response, 404, 'Aktywne wyzwanie nie istnieje.')
        return
      }
      const runId = typeof body.runId === 'string' && RUN_ID.test(body.runId)
        ? body.runId
        : undefined
      if (body.runId !== undefined && !runId) {
        respondError(response, 400, 'Nieprawidłowy identyfikator biegu.')
        return
      }
      const distanceChallenge = challenge.mode === 'metric' &&
        typeof challenge.unit === 'string' &&
        distanceUnitInKilometers(challenge.unit) !== null
      if (runId && !distanceChallenge) {
        respondError(response, 400, 'Wpisy biegowe są dostępne wyłącznie w wyzwaniach dystansowych.')
        return
      }
      if (runId && (
        !validDateOnly(body.runDate) ||
        typeof challenge.startDate !== 'string' ||
        typeof challenge.endDate !== 'string' ||
        body.runDate < challenge.startDate ||
        body.runDate > challenge.endDate ||
        body.runDate > getCurrentChallengeDate()
      )) {
        respondError(response, 400, 'Data biegu musi przypadać w terminie wyzwania i nie może być przyszła.')
        return
      }
      const entry = challenge.entries.find(item => isRecord(item) && item.athleteId === session.athleteId)
      const runAlreadyExists = Boolean(runId) && challenge.entries.some(item =>
        isRecord(item) && Array.isArray(item.runs) &&
          item.runs.some(run => isRecord(run) && run.id === runId)
      )
      if (runAlreadyExists) {
        respondError(response, 409, 'Ten bieg został już zapisany.')
        return
      }
      if (isRecord(entry) && !runId &&
          (entry.status === 'approved' || entry.status === undefined && entry.completed === true)) {
        respondError(response, 409, 'Zatwierdzonego zgłoszenia nie można edytować.')
        return
      }
      if (typeof body.imageDataUrl !== 'string') {
        respondError(response, 400, 'Nie przesłano zdjęcia.')
        return
      }
      const match = DATA_URL.exec(body.imageDataUrl)
      if (!match) {
        respondError(response, 400, 'Nieprawidłowy format zdjęcia.')
        return
      }
      const mimeType = match[1].toLowerCase()
      const extension = mimeType.slice('image/'.length).replace('jpeg', 'jpg')
      const bytes = Buffer.from(match[2], 'base64')
      if (!bytes.length) {
        respondError(response, 400, 'Przesłane zdjęcie jest puste.')
        return
      }
      const proofPath = `${body.challengeId}/${session.athleteId}/${runId ?? randomUUID()}.${extension}`
      await ensureProofBucket(db.storage)
      const { error } = await db.storage.from(BUCKET).upload(proofPath, bytes, {
        contentType: mimeType,
        upsert: false
      })
      if (error) throw error
      response.status(200).json({ proofPath })
      return
    }

    if (body.action === 'preview') {
      if (session.role !== 'coach' || typeof body.proofPath !== 'string' || !PROOF_PATH.test(body.proofPath)) {
        respondError(response, 403, 'Podgląd zdjęcia jest dostępny wyłącznie dla trenera.')
        return
      }
      const isReferenced = challenges.some(challenge =>
        Array.isArray(challenge.entries) && challenge.entries.some(entry => {
          if (!isRecord(entry)) return false
          return entry.proofPath === body.proofPath ||
            Array.isArray(entry.runs) && entry.runs.some(run =>
              isRecord(run) && run.proofPath === body.proofPath
            )
        })
      )
      if (!isReferenced) {
        respondError(response, 404, 'Zdjęcie nie jest już dostępne.')
        return
      }
      const { data, error } = await db.storage.from(BUCKET).createSignedUrl(body.proofPath, 60)
      if (error) throw error
      response.status(200).json({ url: data.signedUrl })
      return
    }

    if (body.action === 'deleteChallenge') {
      if (session.role !== 'coach' || !Number.isSafeInteger(body.challengeId)) {
        respondError(response, 403, 'Usuwanie wyzwań jest dostępne wyłącznie dla trenera.')
        return
      }
      const challenge = challenges.find(item => item.id === body.challengeId)
      if (!challenge) {
        respondError(response, 404, 'Nie znaleziono wyzwania.')
        return
      }
      const proofPaths = Array.isArray(challenge.entries)
        ? [...new Set(challenge.entries.flatMap(entry => {
            if (!isRecord(entry)) return []
            const paths = [
              ...(typeof entry.proofPath === 'string' && PROOF_PATH.test(entry.proofPath) ? [entry.proofPath] : [])
            ]
            if (Array.isArray(entry.runs)) {
              paths.push(...entry.runs.flatMap(run =>
                isRecord(run) && typeof run.proofPath === 'string' && PROOF_PATH.test(run.proofPath)
                  ? [run.proofPath]
                  : []
              ))
            }
            return paths
          }))]
        : []
      if (proofPaths.length) {
        const { error } = await db.storage.from(BUCKET).remove(proofPaths)
        if (error) throw error
      }
      await writeAppState({
        ...state,
        challenges: challenges.filter(item => item.id !== body.challengeId),
        ...(Array.isArray(state.weeklyRatings)
          ? { weeklyRatings: recalculateChallengeFormBonuses(state.weeklyRatings, challenges.filter(item => item.id !== body.challengeId)) }
          : {}),
        updatedAt: nextStateUpdatedAt(state.updatedAt)
      })
      response.status(200).json({ ok: true, removedProofs: proofPaths.length })
      return
    }

    if (body.action === 'review') {
      if (session.role !== 'coach' ||
          !Number.isSafeInteger(body.challengeId) ||
          !Number.isSafeInteger(body.athleteId) ||
          (body.decision !== 'approved' && body.decision !== 'rejected')) {
        respondError(response, 403, 'Nieprawidłowa lub niedozwolona weryfikacja.')
        return
      }
      const challengeIndex = challenges.findIndex(item => item.id === body.challengeId)
      const challenge = challenges[challengeIndex]
      if (!challenge || !Array.isArray(challenge.entries)) {
        respondError(response, 404, 'Nie znaleziono wyzwania.')
        return
      }
      const entryIndex = challenge.entries.findIndex(entry =>
        isRecord(entry) && entry.athleteId === body.athleteId
      )
      const currentEntry = challenge.entries[entryIndex]
      if (!isRecord(currentEntry)) {
        respondError(response, 404, 'Nie znaleziono zgłoszenia do weryfikacji.')
        return
      }
      const runId = typeof body.runId === 'string' && RUN_ID.test(body.runId)
        ? body.runId
        : undefined
      if (body.runId !== undefined && !runId) {
        respondError(response, 400, 'Nieprawidłowy identyfikator biegu.')
        return
      }

      if (runId) {
        if (challenge.mode !== 'metric' || typeof challenge.unit !== 'string' ||
            distanceUnitInKilometers(challenge.unit) === null || !Array.isArray(currentEntry.runs)) {
          respondError(response, 400, 'Wyzwanie nie obsługuje osobnych wpisów biegowych.')
          return
        }
        const run = currentEntry.runs.find(item => isRecord(item) && item.id === runId)
        if (!isRecord(run) || run.status === 'rejected' ||
            run.status !== 'pending' && !(run.status === 'approved' && body.decision === 'rejected')) {
          respondError(response, 404, 'Nie znaleziono biegu oczekującego na weryfikację.')
          return
        }
        const proofPath = typeof run.proofPath === 'string' && PROOF_PATH.test(run.proofPath)
          ? run.proofPath
          : undefined
        if (body.decision === 'approved' && challenge.requirePhoto === true && !proofPath) {
          respondError(response, 400, 'Ten bieg wymaga osobnego zdjęcia potwierdzającego.')
          return
        }
        const typedEntries = challenge.entries.filter(isChallengeDistanceEntry)
        if (typedEntries.length !== challenge.entries.length) {
          respondError(response, 400, 'Dane wpisów biegowych są nieprawidłowe.')
          return
        }
        if (proofPath) {
          const { error } = await db.storage.from(BUCKET).remove([proofPath])
          if (error) throw error
        }
        const reviewedAt = new Date().toISOString()
        const distanceChallenge = {
          title: typeof challenge.title === 'string' ? challenge.title : '',
          description: typeof challenge.description === 'string' ? challenge.description : undefined,
          mode: 'metric' as const,
          unit: challenge.unit,
          formBonus: bonus(challenge.formBonus)
        }
        const nextChallenge = {
          ...challenge,
          cleanedProofCount: (typeof challenge.cleanedProofCount === 'number' ? challenge.cleanedProofCount : 0) +
            (proofPath || typeof run.proofImage === 'string' ? 1 : 0),
          entries: reviewChallengeDistanceRun(
            typedEntries,
            distanceChallenge,
            body.athleteId as number,
            runId,
            body.decision,
            reviewedAt
          )
        }
        challenges[challengeIndex] = nextChallenge
        await writeAppState({
          ...state,
          challenges,
          ...(Array.isArray(state.weeklyRatings)
            ? { weeklyRatings: recalculateChallengeFormBonuses(state.weeklyRatings, challenges) }
            : {}),
          updatedAt: nextStateUpdatedAt(state.updatedAt)
        })
        response.status(200).json({ challenge: nextChallenge })
        return
      }

      if (currentEntry.completed !== true) {
        respondError(response, 404, 'Nie znaleziono zgłoszenia do weryfikacji.')
        return
      }
      if (body.decision === 'approved' && challenge.mode === 'metric' &&
          (typeof currentEntry.value !== 'number' || !Number.isFinite(currentEntry.value) || currentEntry.value <= 0)) {
        respondError(response, 400, 'Nie można zatwierdzić zgłoszenia bez prawidłowego wyniku.')
        return
      }

      const proofPath = typeof currentEntry.proofPath === 'string' &&
        PROOF_PATH.test(currentEntry.proofPath)
        ? currentEntry.proofPath
        : undefined
      if (body.decision === 'approved' && challenge.requirePhoto === true &&
          !proofPath && typeof currentEntry.proofImage !== 'string') {
        respondError(response, 400, 'To wyzwanie wymaga zdjęcia potwierdzającego.')
        return
      }
      if (proofPath) {
        const { error } = await db.storage.from(BUCKET).remove([proofPath])
        if (error) throw error
      }
      const nextEntry: Record<string, unknown> = {
        athleteId: body.athleteId,
        ...(typeof currentEntry.value === 'number' ? { value: currentEntry.value } : {}),
        completed: true,
        ...(typeof currentEntry.submittedAt === 'string' ? { submittedAt: currentEntry.submittedAt } : {}),
        ...(typeof currentEntry.note === 'string' ? { note: currentEntry.note } : {}),
        status: body.decision,
        reviewedAt: new Date().toISOString(),
        awardedPoints: body.decision === 'approved' ? bonus(challenge.formBonus) : 0
      }
      const nextChallenge = {
        ...challenge,
        cleanedProofCount: (typeof challenge.cleanedProofCount === 'number' ? challenge.cleanedProofCount : 0) +
          (proofPath || typeof currentEntry.proofImage === 'string' ? 1 : 0),
        entries: challenge.entries.map((entry, index) => index === entryIndex ? nextEntry : entry)
      }
      challenges[challengeIndex] = nextChallenge
      await writeAppState({
        ...state,
        challenges,
        ...(Array.isArray(state.weeklyRatings)
          ? { weeklyRatings: recalculateChallengeFormBonuses(state.weeklyRatings, challenges) }
          : {}),
        updatedAt: nextStateUpdatedAt(state.updatedAt)
      })
      response.status(200).json({ challenge: nextChallenge })
      return
    }

    respondError(response, 400, 'Nieobsługiwana operacja zdjęcia.')
  } catch (error) {
    console.error('Challenge proof storage error:', error)
    respondError(response, 503, 'Nie udało się przetworzyć zdjęcia wyzwania. Spróbuj ponownie.')
  }
}
