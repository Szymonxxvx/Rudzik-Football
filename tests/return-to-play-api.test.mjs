import { test } from 'node:test'
import assert from 'node:assert/strict'
import { registerHooks } from 'node:module'

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier === '../server/security.js' || specifier === '../server/return-to-play.js') {
      return nextResolve(specifier.replace(/\.js$/, '.ts'), context)
    }
    return nextResolve(specifier, context)
  }
})

const { default: handler } = await import('../api/return-to-play.ts')
const { createSession, setSessionCookie } = await import('../server/security.ts')

test('API ogranicza odczyt i zapis zawodnika do jego planu oraz wykrywa konflikt wersji', async () => {
  const previousFetch = globalThis.fetch
  const oldEnv = { ...process.env }
  process.env.SUPABASE_URL = 'https://example.invalid'
  process.env.SUPABASE_SERVICE_ROLE_KEY = 'test'
  process.env.APP_SESSION_SECRET = 'a'.repeat(32)
  const injury = {
    name: 'Uraz', status: 'Trening indywidualny', returnDate: '', recommendations: '',
    createdAt: '2026-01-01T00:00:00.000Z',
    exercises: [{ id: 'one', name: 'Mostek', dose: '', tip: '', image: '', completedAt: null }],
    reports: []
  }
  const firstId = 'c4b8bac5-2895-4e51-8083-8b2df90c246a'
  const secondId = '539cf337-ceaa-4461-a091-77fb2eb0dc10'
  const records = [
    { id: firstId, athlete_id: 1, revision: 1, data: injury },
    { id: secondId, athlete_id: 2, revision: 1, data: injury }
  ]
  globalThis.fetch = async (input, init) => {
    const url = new URL(String(input))
    if (url.pathname.endsWith('/app_state')) {
      return Response.json({ payload: { athletes: [
        { id: 1, statsConsentAcceptedAt: '2026-01-01T00:00:00.000Z' },
        { id: 2, statsConsentAcceptedAt: '2026-01-01T00:00:00.000Z' }
      ] } })
    }
    if (!url.pathname.endsWith('/return_to_play')) throw new Error('Nieoczekiwany adres bazy')
    const selected = records.filter(record =>
      (!url.searchParams.has('id') || url.searchParams.get('id') === `eq.${record.id}`) &&
      (!url.searchParams.has('athlete_id') || url.searchParams.get('athlete_id') === `eq.${record.athlete_id}`) &&
      (!url.searchParams.has('revision') || url.searchParams.get('revision') === `eq.${record.revision}`)
    )
    if (init?.method === 'PATCH') {
      const updates = JSON.parse(String(init.body))
      selected.forEach(record => Object.assign(record, updates))
    }
    const single = new Headers(init?.headers).get('accept')?.includes('application/vnd.pgrst.object')
    return Response.json(single ? selected[0] ?? null : selected)
  }
  try {
    let cookie = ''
    setSessionCookie({ setHeader: (_name, value) => { cookie = String(value).split(';')[0] } }, createSession('player', 1))
    async function call(method, body, sessionCookie = cookie) {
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
    assert.equal((await call('GET', undefined, '')).status, 401)
    const read = await call('GET')
    assert.equal(read.status, 200)
    assert.deepEqual(read.result.records.map(record => record.athlete_id), [1])
    assert.equal((await call('POST', { id: secondId, athleteId: 2, revision: 1, action: 'completion', exerciseId: 'one', completed: true })).status, 403)
    assert.equal((await call('POST', { id: firstId, athleteId: 1, revision: 1, action: 'save', data: injury })).status, 400)
    const saved = await call('POST', { id: firstId, athleteId: 1, revision: 1, action: 'completion', exerciseId: 'one', completed: true })
    assert.equal(saved.status, 200)
    assert.ok(saved.result.record.data.exercises[0].completedAt)
    assert.equal((await call('POST', { id: firstId, athleteId: 1, revision: 1, action: 'completion', exerciseId: 'one', completed: false })).status, 409)
    assert.equal(records[1].data.exercises[0].completedAt, null)
  } finally {
    globalThis.fetch = previousFetch
    for (const key of ['SUPABASE_URL', 'SUPABASE_SERVICE_ROLE_KEY', 'APP_SESSION_SECRET']) {
      if (oldEnv[key] === undefined) delete process.env[key]
      else process.env[key] = oldEnv[key]
    }
  }
})
