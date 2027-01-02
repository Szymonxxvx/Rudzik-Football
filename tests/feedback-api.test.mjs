import { test } from 'vitest'
import assert from 'node:assert/strict'
import { registerHooks } from 'node:module'

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier === '../server/security.js') return nextResolve('../server/security.ts', context)
    return nextResolve(specifier, context)
  }
})

const { default: stateHandler } = await import('../api/state.ts')
const { default: commentHandler } = await import('../api/test-comment.ts')
const { createSession, setSessionCookie } = await import('../server/security.ts')

test('test comments are private, editable only by their owner and survive player state updates', async () => {
  const previousFetch = globalThis.fetch
  const oldEnv = { ...process.env }
  process.env.SUPABASE_URL = 'https://example.invalid'
  process.env.SUPABASE_SERVICE_ROLE_KEY = 'test'
  process.env.APP_SESSION_SECRET = 'a'.repeat(32)
  let state = {
    coachPin: '12345678',
    athletes: [
      { id: 1, name: 'A', pin: '1234', statsConsentAcceptedAt: '2026-01-01' },
      { id: 2, name: 'B', pin: '5678', statsConsentAcceptedAt: '2026-01-01' }
    ],
    tests: [{ id: 10, name: 'Test', allowPlayerEntry: true }],
    measurements: [
      { id: 11, athleteId: 1, testId: 10, date: '2026-01-01', attempts: [1], leftAttempts: [], rightAttempts: [], enteredByPlayer: true },
      { id: 12, athleteId: 2, testId: 10, date: '2026-01-01', attempts: [2], leftAttempts: [], rightAttempts: [], enteredByPlayer: true, playerComment: 'Prywatne', playerCommentUpdatedAt: '2026-01-02T00:00:00Z' }
    ],
    matches: [],
    challenges: [{
      id: 21, active: false, title: 'Starsze wyzwanie',
      entries: [{ athleteId: 1, completed: true, submittedAt: '2026-01-01', note: 'Gotowe', status: 'approved', reviewedAt: '2026-01-02T00:00:00Z' }]
    }],
    seasonGoals: [], trainingNotes: [], feedbackRead: { 'measurement:12': 'v1' }
  }
  globalThis.fetch = async (input, init) => {
    const url = new URL(String(input))
    if (!url.pathname.endsWith('/rest/v1/app_state')) throw new Error(`Unexpected request: ${url.pathname}`)
    if (init?.method === 'GET') return Response.json({ payload: state })
    if (init?.method === 'POST') {
      state = JSON.parse(String(init.body)).payload
      return new Response(null, { status: 204 })
    }
    throw new Error('Unexpected method')
  }
  function cookie(role, athleteId) {
    let value = ''
    setSessionCookie({ setHeader: (_name, header) => { value = String(header).split(';')[0] } }, createSession(role, athleteId))
    return value
  }
  async function call(handler, method, body, sessionCookie) {
    let status = 200
    let result
    const response = {
      setHeader() {},
      status(code) { status = code; return this },
      json(data) { result = data },
      end() {}
    }
    await handler({ method, headers: { cookie: sessionCookie }, body }, response)
    return { status, result }
  }
  try {
    const player = cookie('player', 1)
    const coach = cookie('coach')
    const initial = await call(stateHandler, 'GET', undefined, player)
    assert.equal(initial.status, 200)
    assert.equal('feedbackRead' in initial.result.payload, false)
    assert.equal('playerComment' in initial.result.payload.measurements[1], false)
    assert.equal('playerCommentUpdatedAt' in initial.result.payload.measurements[1], false)
    const stateUpdate = await call(stateHandler, 'POST', { payload: initial.result.payload, expectedUpdatedAt: null }, player)
    assert.equal(stateUpdate.status, 200)
    assert.equal(state.measurements[1].playerComment, 'Prywatne')
    assert.deepEqual(state.feedbackRead, { 'measurement:12': 'v1' })
    assert.equal(state.challenges[0].active, false)
    assert.equal(state.challenges[0].entries[0].status, 'approved')
    assert.equal(state.challenges[0].entries[0].note, 'Gotowe')
    const stale = await call(stateHandler, 'GET', undefined, player)
    const forged = structuredClone(stale.result.payload)
    forged.challenges[0].entries[0].status = 'rejected'
    assert.equal((await call(stateHandler, 'POST', {
      payload: forged, expectedUpdatedAt: stale.result.payload.updatedAt
    }, player)).status, 400)
    assert.equal(state.challenges[0].entries[0].status, 'approved')
    const forgedComment = structuredClone(stale.result.payload)
    forgedComment.measurements[1].playerComment = 'Niedozwolona zmiana'
    assert.equal((await call(stateHandler, 'POST', {
      payload: forgedComment, expectedUpdatedAt: stale.result.payload.updatedAt
    }, player)).status, 400)
    assert.equal(state.measurements[1].playerComment, 'Prywatne')

    assert.equal((await call(commentHandler, 'POST', { measurementId: 12, comment: 'Próba zmiany' }, player)).status, 404)
    assert.equal((await call(commentHandler, 'POST', { measurementId: 11, comment: 'x'.repeat(2001) }, player)).status, 400)
    assert.equal((await call(commentHandler, 'POST', { measurementId: 11, comment: 'Pierwszy' }, player)).status, 200)
    assert.equal((await call(commentHandler, 'POST', { measurementId: 11, comment: 'Poprawiony' }, player)).status, 200)
    assert.equal(state.measurements[0].playerComment, 'Poprawiony')
    assert.equal(state.measurements[1].playerComment, 'Prywatne')
    assert.equal((await call(stateHandler, 'POST', {
      payload: stale.result.payload,
      expectedUpdatedAt: stale.result.payload.updatedAt
    }, player)).status, 409)
    assert.equal(state.measurements[0].playerComment, 'Poprawiony')
    const coachRead = await call(stateHandler, 'GET', undefined, coach)
    assert.equal(coachRead.result.payload.measurements[0].playerComment, 'Poprawiony')
    coachRead.result.payload.matches = [{
      id: 20, date: '2026-01-03', opponent: 'Rywale', result: '—', playerStats: [],
      description: 'Zbiórka przy wejściu'
    }]
    coachRead.result.payload.tests[0].description = 'Wykonaj trzy próby'
    assert.equal((await call(stateHandler, 'POST', { payload: coachRead.result.payload }, coach)).status, 200)
    const otherRead = await call(stateHandler, 'GET', undefined, cookie('player', 2))
    assert.equal('playerComment' in otherRead.result.payload.measurements[0], false)
    assert.equal(otherRead.result.payload.measurements[1].playerComment, 'Prywatne')
    assert.equal(otherRead.result.payload.matches[0].description, 'Zbiórka przy wejściu')
    assert.equal(otherRead.result.payload.tests[0].description, 'Wykonaj trzy próby')
    coachRead.result.payload.matches[0].description = 'x'.repeat(2001)
    assert.equal((await call(stateHandler, 'POST', { payload: coachRead.result.payload }, coach)).status, 400)
  } finally {
    globalThis.fetch = previousFetch
    for (const key of ['SUPABASE_URL', 'SUPABASE_SERVICE_ROLE_KEY', 'APP_SESSION_SECRET']) {
      if (oldEnv[key] === undefined) delete process.env[key]
      else process.env[key] = oldEnv[key]
    }
  }
})

test('hidden lineup and set pieces are withheld, preserved on player save, and revealed to players when enabled', async () => {
  const previousFetch = globalThis.fetch
  const oldEnv = { ...process.env }
  process.env.SUPABASE_URL = 'https://example.invalid'
  process.env.SUPABASE_SERVICE_ROLE_KEY = 'test'
  process.env.APP_SESSION_SECRET = 'a'.repeat(32)
  const variant = { id: 'a', name: 'Wariant A', category: 'corner-attack', note: 'Krótko', players: [{ athleteId: 1, x: 10, y: 20 }] }
  let state = {
    coachPin: '12345678',
    athletes: [
      { id: 1, name: 'A', pin: '1234', statsConsentAcceptedAt: '2026-01-01' },
      { id: 2, name: 'B', pin: '5678', statsConsentAcceptedAt: '2026-01-01' }
    ],
    tests: [], measurements: [], challenges: [], seasonGoals: [], trainingNotes: [],
    matches: [{
      id: 20, date: '2027-01-03', opponent: 'Rywale', result: '—', status: 'planned',
      formation: '1-4-3-3', hideLineup: true, coachPrivateNote: 'Tajny skład', setPieces: [variant],
      playerStats: [
        { athleteId: 1, role: 'starter', pitchSlotId: 'st', pitchRoleLabel: 'Napastnik', minutes: 0, goals: 0, assists: 0 },
        { athleteId: 2, role: 'bench', minutes: 0, goals: 0, assists: 0 }
      ]
    }]
  }
  globalThis.fetch = async (_input, init) => {
    if (init?.method === 'GET') return Response.json({ payload: state })
    if (init?.method === 'POST') {
      state = JSON.parse(String(init.body)).payload
      return new Response(null, { status: 204 })
    }
    throw new Error('Unexpected method')
  }
  function cookie(role, athleteId) {
    let value = ''
    setSessionCookie({ setHeader: (_name, header) => { value = String(header).split(';')[0] } }, createSession(role, athleteId))
    return value
  }
  async function call(method, body, sessionCookie) {
    let status = 200
    let result
    const response = {
      setHeader() {},
      status(code) { status = code; return this },
      json(data) { result = data },
      end() {}
    }
    await stateHandler({ method, headers: { cookie: sessionCookie }, body }, response)
    return { status, result }
  }
  try {
    const player = cookie('player', 1)
    const coach = cookie('coach')
    const coachInitial = await call('GET', undefined, coach)
    assert.equal(coachInitial.result.payload.matches[0].playerStats[0].role, 'starter')
    assert.deepEqual(coachInitial.result.payload.matches[0].setPieces, [variant])
    const read = await call('GET', undefined, player)
    const hidden = read.result.payload.matches[0]
    assert.equal(hidden.hideLineup, true)
    for (const field of ['formation', 'coachPrivateNote', 'setPieces']) assert.equal(field in hidden, false)
    for (const stat of hidden.playerStats) {
      for (const field of ['role', 'pitchSlotId', 'pitchRoleLabel', 'minutes']) assert.equal(field in stat, false)
    }
    const forged = structuredClone(read.result.payload)
    forged.matches[0].playerStats[0].role = 'bench'
    assert.equal((await call('POST', { payload: forged }, player)).status, 400)
    const forgedTactics = structuredClone(read.result.payload)
    forgedTactics.matches[0].setPieces = []
    assert.equal((await call('POST', { payload: forgedTactics }, player)).status, 400)
    const forgedVisibility = structuredClone(read.result.payload)
    forgedVisibility.matches[0].hideLineup = false
    assert.equal((await call('POST', { payload: forgedVisibility }, player)).status, 400)
    read.result.payload.matches[0].playerStats[0].playerNote = 'Gotowy'
    assert.equal((await call('POST', { payload: read.result.payload }, player)).status, 200)
    assert.equal(state.matches[0].playerStats[0].playerNote, 'Gotowy')
    assert.equal(state.matches[0].playerStats[0].role, 'starter')
    assert.equal(state.matches[0].playerStats[0].pitchSlotId, 'st')
    assert.deepEqual(state.matches[0].setPieces, [variant])
    assert.equal(state.matches[0].coachPrivateNote, 'Tajny skład')

    const coachRead = await call('GET', undefined, coach)
    coachRead.result.payload.matches[0].setPieces[0].players[0].x = 101
    assert.equal((await call('POST', { payload: coachRead.result.payload }, coach)).status, 400)
    coachRead.result.payload.matches[0].setPieces[0].players[0].x = 10
    coachRead.result.payload.matches[0].setPieces[0].goal = 'invalid'
    assert.equal((await call('POST', { payload: coachRead.result.payload }, coach)).status, 400)
    coachRead.result.payload.matches[0].setPieces[0].goal = 'defense'
    variant.goal = 'defense'
    coachRead.result.payload.matches[0].setPieces[0].deliverySide = 'invalid'
    assert.equal((await call('POST', { payload: coachRead.result.payload }, coach)).status, 400)
    coachRead.result.payload.matches[0].setPieces[0].deliverySide = 'right'
    variant.deliverySide = 'right'
    coachRead.result.payload.matches[0].hideLineup = false
    assert.equal((await call('POST', { payload: coachRead.result.payload }, coach)).status, 200)
    const visible = (await call('GET', undefined, player)).result.payload.matches[0]
    assert.equal(visible.formation, '1-4-3-3')
    assert.equal(visible.playerStats[0].role, 'starter')
    assert.deepEqual(visible.setPieces, [variant])
    assert.equal((await call('POST', { payload: (await call('GET', undefined, player)).result.payload }, player)).status, 200)
  } finally {
    globalThis.fetch = previousFetch
    for (const key of ['SUPABASE_URL', 'SUPABASE_SERVICE_ROLE_KEY', 'APP_SESSION_SECRET']) {
      if (oldEnv[key] === undefined) delete process.env[key]
      else process.env[key] = oldEnv[key]
    }
  }
})
