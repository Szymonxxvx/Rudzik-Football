import { test } from 'node:test'
import assert from 'node:assert/strict'
import { applyPlayerAction, validInjury } from '../server/return-to-play.ts'

function injury() {
  return {
    name: 'Uraz', status: 'Trening indywidualny', returnDate: '', recommendations: 'Bez sprintów',
    createdAt: '2026-12-16T12:00:00.000Z',
    exercises: [{ id: 'one', name: 'Mostek', dose: '3 × 12', tip: '', image: '', completedAt: null }],
    reports: []
  }
}

test('ukończenie i cofnięcie ćwiczenia zmieniają wyłącznie jego datę', () => {
  const data = injury()
  const now = '2026-12-16T13:00:00.000Z'
  const completed = applyPlayerAction(data, { action: 'completion', exerciseId: 'one', completed: true, status: 'Wyleczony' }, now)
  assert.equal((completed.exercises as Array<{ completedAt: string }>)[0].completedAt, now)
  assert.equal(completed.status, 'Trening indywidualny')
  assert.equal((data.exercises[0]).completedAt, null)
  const undone = applyPlayerAction(completed, { action: 'completion', exerciseId: 'one', completed: false }, now)
  assert.equal((undone.exercises as Array<{ completedAt: null }>)[0].completedAt, null)
  assert.throws(() => applyPlayerAction(data, { action: 'completion', exerciseId: 'other', completed: true }, now))
})

test('raport dopisuje tylko do aktywnego planu i waliduje treść', () => {
  const data = injury()
  const now = '2026-12-16T13:00:00.000Z'
  const action = { action: 'report', reportId: 'report-1', feeling: 'Lekki dyskomfort (2–3/10)', comment: '  lekko  ' }
  const result = applyPlayerAction(data, action, now)
  assert.deepEqual(result.reports, [{ id: 'report-1', feeling: action.feeling, comment: 'lekko', createdAt: now }])
  assert.throws(() => applyPlayerAction(result, action, now))
  assert.throws(() => applyPlayerAction(data, { ...action, feeling: 'inny' }, now))
  assert.throws(() => applyPlayerAction(data, { ...action, comment: 'a'.repeat(501) }, now))
  assert.throws(() => applyPlayerAction({ ...data, status: 'Wyleczony' }, action, now))
  assert.throws(() => applyPlayerAction(data, { action: 'save', data: {} }, now))
})

test('walidacja urazu odrzuca zduplikowane ćwiczenia i niebezpieczne adresy', () => {
  const data = injury()
  assert.equal(validInjury(data), true)
  assert.equal(validInjury({ ...data, exercises: [...data.exercises, data.exercises[0]] }), false)
  assert.equal(validInjury({ ...data, exercises: [{ ...data.exercises[0], image: 'javascript:alert(1)' }] }), false)
  assert.equal(validInjury({ ...data, status: 'nieznany' }), false)
})
