import { test, vi } from 'vitest'
import assert from 'node:assert/strict'
import { registerHooks } from 'node:module'

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier === '../server/security.js') {
      return nextResolve('../server/security.ts', context)
    }
    return nextResolve(specifier, context)
  }
})

const { default: handler } = await import('../api/challenge-proof.ts')
const { createSession, setSessionCookie } = await import('../server/security.ts')

function makeResponse() {
  let status = 200
  let result
  return {
    response: {
      setHeader() {},
      status(code) { status = code; return this },
      json(data) { result = data },
      end() {}
    },
    get status() { return status },
    get result() { return result }
  }
}

function sessionCookie(role, athleteId) {
  let cookie = ''
  setSessionCookie(
    { setHeader: (_name, value) => { cookie = String(value).split(';')[0] } },
    createSession(role, athleteId)
  )
  return cookie
}

function restoreEnvironment(oldEnv, previousFetch) {
  globalThis.fetch = previousFetch
  for (const key of ['SUPABASE_URL', 'SUPABASE_SERVICE_ROLE_KEY', 'APP_SESSION_SECRET']) {
    if (oldEnv[key] === undefined) delete process.env[key]
    else process.env[key] = oldEnv[key]
  }
}

test('trener review usuwa zdjęcie i zapisuje wyłącznie status oraz przyznane punkty', async () => {
  const previousFetch = globalThis.fetch
  const oldEnv = { ...process.env }
  process.env.SUPABASE_URL = 'https://example.invalid'
  process.env.SUPABASE_SERVICE_ROLE_KEY = 'test'
  process.env.APP_SESSION_SECRET = 'a'.repeat(32)
  const proofPath = '9/4/01234567-89ab-4cde-8fab-0123456789ab.jpg'
  let state = {
    athletes: [{ id: 4, name: 'Zawodnik 4', statsConsentAcceptedAt: '2026-01-01T00:00:00.000Z' }],
    weeklyRatings: [{
      weekStart: new Date().toISOString().slice(0, 10),
      weekEnd: new Date().toISOString().slice(0, 10),
      groupAverage: 90,
      entries: [{
        athleteId: 4, finalRating: 90, displayRating: 90, beyondScaleBonus: 0,
        breakdown: {
          base: 60, attendancePts: 10, latePts: 0, winPts: 0,
          matchPts: 0, challengePts: 0, surveyPts: 20, coachPts: 0
        }
      }]
    }],
    challenges: [{
      id: 9, title: 'Dystans', mode: 'metric', type: 'team', unit: 'm', direction: 'higher',
      requirePhoto: true, active: true, formBonus: 7, cleanedProofCount: 0,
      entries: [{
        athleteId: 4, value: 5300, completed: true, proofPath, note: 'Gotowe',
        submittedAt: '2026-12-22', status: 'pending'
      }]
    }]
  }
  const removed = []
  globalThis.fetch = async (input, init) => {
    const url = new URL(String(input))
    if (url.pathname.endsWith('/rest/v1/app_state')) {
      if (init?.method === 'GET') return Response.json({ payload: state })
      if (init?.method === 'POST') {
        state = JSON.parse(String(init.body)).payload
        return new Response(null, { status: 204 })
      }
    }
    if (url.pathname.endsWith('/storage/v1/object/challenge-proofs') && init?.method === 'DELETE') {
      removed.push(...JSON.parse(String(init.body)).prefixes)
      return Response.json([])
    }
    throw new Error(`Unexpected Supabase request: ${url.pathname}`)
  }

  try {
    const recorder = makeResponse()
    await handler({
      method: 'POST',
      headers: { cookie: sessionCookie('coach') },
      body: { action: 'review', challengeId: 9, athleteId: 4, decision: 'approved' }
    }, recorder.response)
    assert.equal(recorder.status, 200)
    assert.deepEqual(removed, [proofPath])
    assert.equal(recorder.result.challenge.entries[0].status, 'approved')
    assert.equal(recorder.result.challenge.entries[0].awardedPoints, 7)
    assert.equal('proofPath' in recorder.result.challenge.entries[0], false)
    assert.equal('note' in recorder.result.challenge.entries[0], false)
    assert.equal(recorder.result.challenge.cleanedProofCount, 1)
    assert.equal(state.weeklyRatings[0].entries[0].finalRating, 97)
  } finally {
    restoreEnvironment(oldEnv, previousFetch)
  }
})

test('PIN zawodnika przesyła oryginalne zdjęcie do prywatnego Storage bucketu', async () => {
  const previousFetch = globalThis.fetch
  const oldEnv = { ...process.env }
  process.env.SUPABASE_URL = 'https://example.invalid'
  process.env.SUPABASE_SERVICE_ROLE_KEY = 'test'
  process.env.APP_SESSION_SECRET = 'b'.repeat(32)
  let uploaded
  let bucketConfiguration
  globalThis.fetch = async (input, init) => {
    const url = new URL(String(input))
    if (url.pathname.endsWith('/rest/v1/app_state')) {
      return Response.json({
        payload: {
          athletes: [{ id: 4, name: 'Zawodnik 4', statsConsentAcceptedAt: '2026-01-01T00:00:00.000Z' }],
          challenges: [{ id: 9, active: true, endDate: '2099-12-31', entries: [] }]
        }
      })
    }
    if (url.pathname.endsWith('/storage/v1/bucket') && init?.method === 'GET') {
      return Response.json([])
    }
    if (url.pathname.endsWith('/storage/v1/bucket') && init?.method === 'POST') {
      bucketConfiguration = JSON.parse(String(init.body))
      return Response.json({ name: 'challenge-proofs' })
    }
    if (url.pathname.includes('/storage/v1/object/challenge-proofs/') && init?.method === 'POST') {
      uploaded = { path: url.pathname, contentType: new Headers(init.headers).get('content-type'), body: init.body }
      return Response.json({ Key: url.pathname })
    }
    throw new Error(`Unexpected Supabase request: ${url.pathname}`)
  }

  try {
    const sourceBytes = Buffer.from('original-image-bytes')
    const recorder = makeResponse()
    await handler({
      method: 'POST',
      headers: { cookie: sessionCookie('player', 4) },
      body: {
        action: 'upload',
        challengeId: 9,
        imageDataUrl: `data:image/jpeg;base64,${sourceBytes.toString('base64')}`
      }
    }, recorder.response)
    assert.equal(recorder.status, 200)
    assert.equal(bucketConfiguration.id, 'challenge-proofs')
    assert.equal(bucketConfiguration.public, false)
    assert.equal(bucketConfiguration.file_size_limit, null)
    assert.equal(uploaded.contentType, 'image/jpeg')
    assert.deepEqual(Buffer.from(uploaded.body), sourceBytes)
    assert.match(recorder.result.proofPath, /^9\/4\/[0-9a-f-]{36}\.jpg$/i)
  } finally {
    restoreEnvironment(oldEnv, previousFetch)
  }
})

test('gracz może dołączyć nowy bieg po zatwierdzeniu wcześniejszych wpisów', async () => {
  const previousFetch = globalThis.fetch
  const oldEnv = { ...process.env }
  process.env.SUPABASE_URL = 'https://example.invalid'
  process.env.SUPABASE_SERVICE_ROLE_KEY = 'test'
  process.env.APP_SESSION_SECRET = 'c'.repeat(32)
  const today = new Date().toISOString().slice(0, 10)
  const runId = '42345678-1234-4234-8234-123456789abc'
  let uploadedPath
  globalThis.fetch = async (input, init) => {
    const url = new URL(String(input))
    if (url.pathname.endsWith('/rest/v1/app_state')) {
      return Response.json({
        payload: {
          athletes: [{ id: 4, name: 'Zawodnik 4', statsConsentAcceptedAt: '2026-01-01T00:00:00.000Z' }],
          challenges: [{
            id: 9, title: 'Miesięczny bieg na 10 km', mode: 'metric', unit: 'km',
            requirePhoto: true, active: true, startDate: '2020-01-01', endDate: '2099-12-31',
            entries: [{
              athleteId: 4, completed: true, status: 'approved', submittedAt: '2026-12-10',
              runs: [{
                id: '12345678-1234-4234-8234-123456789abc', date: '2026-12-10',
                value: 10, status: 'approved', submittedAt: '2026-12-10',
                reviewedAt: '2026-12-10T12:00:00.000Z'
              }]
            }]
          }]
        }
      })
    }
    if (url.pathname.endsWith('/storage/v1/bucket') && init?.method === 'GET') {
      return Response.json([{ id: 'challenge-proofs' }])
    }
    if (url.pathname.endsWith('/storage/v1/bucket/challenge-proofs') && init?.method === 'PUT') {
      return Response.json({ name: 'challenge-proofs' })
    }
    if (url.pathname.includes('/storage/v1/object/challenge-proofs/') && init?.method === 'POST') {
      uploadedPath = url.pathname
      return Response.json({ Key: url.pathname })
    }
    throw new Error(`Unexpected Supabase request: ${url.pathname}`)
  }

  try {
    const sourceBytes = Buffer.from('second-run-proof')
    const recorder = makeResponse()
    await handler({
      method: 'POST',
      headers: { cookie: sessionCookie('player', 4) },
      body: {
        action: 'upload',
        challengeId: 9,
        runId,
        runDate: today,
        imageDataUrl: `data:image/jpeg;base64,${sourceBytes.toString('base64')}`
      }
    }, recorder.response)
    assert.equal(recorder.status, 200)
    assert.equal(recorder.result.proofPath, `9/4/${runId}.jpg`)
    assert.ok(uploadedPath.endsWith(`/${runId}.jpg`))
  } finally {
    restoreEnvironment(oldEnv, previousFetch)
  }
})

test('zatwierdza bieg osobno, usuwa jego zdjęcie i cofa bonus po cofnięciu biegu', async () => {
  vi.useFakeTimers()
  vi.setSystemTime(new Date('2026-12-22T12:00:00Z'))
  const previousFetch = globalThis.fetch
  const oldEnv = { ...process.env }
  process.env.SUPABASE_URL = 'https://example.invalid'
  process.env.SUPABASE_SERVICE_ROLE_KEY = 'test'
  process.env.APP_SESSION_SECRET = 'd'.repeat(32)
  const today = new Date().toISOString().slice(0, 10)
  const runId = '52345678-1234-4234-8234-123456789abc'
  const proofPath = `9/4/${runId}.jpg`
  let state = {
    weeklyRatings: [{
      weekStart: today,
      weekEnd: today,
      groupAverage: 95,
      entries: [{
        athleteId: 4, finalRating: 95, displayRating: 95, beyondScaleBonus: 0,
        breakdown: {
          base: 60, attendancePts: 10, latePts: 0, winPts: 0,
          matchPts: 0, challengePts: 0, surveyPts: 20, coachPts: 0
        }
      }]
    }, {
      weekStart: '2026-12-15',
      weekEnd: '2026-12-15',
      groupAverage: 60,
      entries: [{ athleteId: 4, finalRating: 60, displayRating: 60 }]
    }],
    challenges: [{
      id: 9, title: 'Miesięczny bieg na 10 km', mode: 'metric', unit: 'km',
      requirePhoto: true, active: true, formBonus: 5, cleanedProofCount: 0,
      entries: [{
        athleteId: 4, completed: false, status: 'pending', submittedAt: today,
        runs: [
          {
            id: '12345678-1234-4234-8234-123456789abc',
            date: today, value: 4, status: 'approved', submittedAt: today,
            reviewedAt: `${today}T10:00:00.000Z`
          },
          {
            id: runId, date: today, value: 6, status: 'pending',
            proofPath, submittedAt: today
          }
        ]
      }]
    }, {
      id: 10,
      entries: [{
        athleteId: 4, completed: true, status: 'approved', awardedPoints: 3,
        submittedAt: '2026-12-15', reviewedAt: `${today}T10:00:00.000Z`
      }]
    }]
  }
  const removed = []
  globalThis.fetch = async (input, init) => {
    const url = new URL(String(input))
    if (url.pathname.endsWith('/rest/v1/app_state')) {
      if (init?.method === 'GET') return Response.json({ payload: state })
      if (init?.method === 'POST') {
        state = JSON.parse(String(init.body)).payload
        return new Response(null, { status: 204 })
      }
    }
    if (url.pathname.endsWith('/storage/v1/object/challenge-proofs') && init?.method === 'DELETE') {
      removed.push(...JSON.parse(String(init.body)).prefixes)
      return Response.json([])
    }
    throw new Error(`Unexpected Supabase request: ${url.pathname}`)
  }

  try {
    const sendReview = async decision => {
      const recorder = makeResponse()
      await handler({
        method: 'POST',
        headers: { cookie: sessionCookie('coach') },
        body: { action: 'review', challengeId: 9, athleteId: 4, runId, decision }
      }, recorder.response)
      assert.equal(recorder.status, 200)
      return recorder.result
    }

    const approved = await sendReview('approved')
    assert.deepEqual(removed, [proofPath])
    assert.equal(approved.challenge.entries[0].completed, true)
    assert.equal(approved.challenge.entries[0].awardedPoints, 5)
    assert.equal(approved.challenge.entries[0].runs[1].status, 'approved')
    assert.equal('proofPath' in approved.challenge.entries[0].runs[1], false)
    assert.equal(state.weeklyRatings[0].entries[0].finalRating, 100)
    assert.equal(state.weeklyRatings[0].groupAverage, 100)

    vi.setSystemTime(new Date('2026-12-29T12:00:00Z'))
    const revoked = await sendReview('rejected')
    assert.equal(revoked.challenge.entries[0].completed, false)
    assert.equal(revoked.challenge.entries[0].awardedPoints, 0)
    assert.equal(state.weeklyRatings[0].entries[0].finalRating, 98)
    assert.equal(state.weeklyRatings[0].groupAverage, 98)
    assert.equal(state.weeklyRatings[1].entries[0].finalRating, 60)

    const deleted = makeResponse()
    await handler({
      method: 'POST',
      headers: { cookie: sessionCookie('coach') },
      body: { action: 'deleteChallenge', challengeId: 10 }
    }, deleted.response)
    assert.equal(deleted.status, 200)
    assert.equal(state.weeklyRatings[0].entries[0].finalRating, 95)
    assert.equal(state.weeklyRatings[0].groupAverage, 95)
  } finally {
    restoreEnvironment(oldEnv, previousFetch)
    vi.useRealTimers()
  }
})
