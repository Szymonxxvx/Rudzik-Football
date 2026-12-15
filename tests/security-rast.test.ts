import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mergePlayerPayload, redactOtherRastMeasurements } from '../server/security.ts'

function fixture() {
  const measurements = [
    { id: 1, athleteId: 1, testId: 1, date: '2026-01-01', attempts: [30], leftAttempts: [], rightAttempts: [], rast: { power: { mass: 70 } } },
    { id: 2, athleteId: 2, testId: 1, date: '2026-01-01', attempts: [31], leftAttempts: [], rightAttempts: [], rast: { power: { mass: 80 } } }
  ]
  const athletes = [{ id: 1, name: 'Gracz 1', pin: '1234' }, { id: 2, name: 'Gracz 2', pin: '5678' }]
  const current = {
    coachPin: '87654321', athletes, measurements, tests: [{ id: 1, allowPlayerEntry: true }],
    matches: [], challenges: [], seasonGoals: [], trainingNotes: []
  }
  const proposed = {
    ...current,
    athletes: athletes.map(({ id, name }) => ({ id, name })),
    measurements: redactOtherRastMeasurements(measurements, 1)
  }
  return { current, proposed, measurements }
}

test('gracz widzi tylko swoje szczegóły RAST, zapis nie usuwa cudzych danych', () => {
  const { current, proposed, measurements } = fixture()
  assert.deepEqual(proposed.measurements[0], measurements[0])
  assert.equal('rast' in (proposed.measurements[1] as object), false)
  assert.deepEqual(mergePlayerPayload(current, proposed, 1).measurements, measurements)
  assert.ok(measurements[1].rast)
})

test('gracz nie może zmieniać ani usuwać cudzych pomiarów lub własnych szczegółów', () => {
  const { current, proposed } = fixture()
  const redacted = proposed.measurements as Array<Record<string, unknown>>
  assert.throws(() => mergePlayerPayload(current, {
    ...proposed, measurements: [redacted[0], { ...redacted[1], attempts: [1] }]
  }, 1))
  assert.throws(() => mergePlayerPayload(current, {
    ...proposed, measurements: [redacted[0], { ...redacted[1], rast: { power: { mass: 10 } } }]
  }, 1))
  const { rast: _removed, ...ownWithoutRast } = redacted[0]
  assert.throws(() => mergePlayerPayload(current, {
    ...proposed, measurements: [ownWithoutRast, redacted[1]]
  }, 1))
})

test('gracz nie może dopisać szczegółów RAST przez zwykły formularz', () => {
  const { current, proposed } = fixture()
  assert.throws(() => mergePlayerPayload(current, {
    ...proposed,
    measurements: [...proposed.measurements, {
      id: 3, athleteId: 1, testId: 1, date: '2026-01-01', attempts: [30],
      leftAttempts: [], rightAttempts: [], enteredByPlayer: true, rast: { power: { mass: 1 } }
    }]
  }, 1))
})
