import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  getChallengeDistanceProgress,
  getChallengeMetricProgress,
  getApprovedChallengeValue,
  sumChallengeValues,
  reviewChallengeDistanceRun
} from '../src/challenge-progress.js'

test('oblicza indywidualny postęp względem dystansu w opisie', () => {
  assert.deepEqual(
    getChallengeDistanceProgress({
      title: 'Wyzwanie biegowe',
      description: 'Przebiegnij 5 km.',
      mode: 'metric',
      unit: 'km'
    }, 2.75),
    { completedKm: 2.75, targetKm: 5, remainingKm: 2.25, percentage: 55 }
  )
})

test('sumuje tylko zatwierdzone wyniki drużyny i zachowuje dziesiętne', () => {
  const entries = [
    { completed: false, runs: [
      { status: 'approved', value: 0.1 },
      { status: 'approved', value: 0.2 },
      { status: 'pending', value: 5 },
      { status: 'rejected', value: 10 }
    ] },
    { completed: true, status: 'approved', value: 0.3 },
    { completed: true, status: 'pending', value: 10 }
  ]
  assert.equal(getApprovedChallengeValue(entries[0]), 0.3)
  assert.equal(sumChallengeValues(entries.map(getApprovedChallengeValue)), 0.6)
  assert.equal(getApprovedChallengeValue(undefined), 0)
  assert.equal(sumChallengeValues([1e-7, 2e-7]), 3e-7)
})

test('próg i brakujący dystans nie gubią ułamków', () => {
  const challenge = { title: 'Cel 0,3 km', mode: 'metric', unit: 'km', formBonus: 5 }
  assert.equal(getChallengeDistanceProgress(challenge, 0.1).remainingKm, 0.2)
  assert.equal(getChallengeDistanceProgress(challenge, 0.29999).percentage, 99.9)
  const entry = {
    athleteId: 7, completed: false, status: 'pending', submittedAt: '2026-12-22',
    runs: [
      { id: 'a', status: 'approved', value: 0.1 },
      { id: 'b', status: 'approved', value: 0.1 },
      { id: 'c', status: 'pending', value: 0.1 }
    ]
  }
  const [result] = reviewChallengeDistanceRun([entry], challenge, 7, 'c', 'approved', '2026-12-22')
  assert.equal(result.completed, true)
  assert.equal(result.awardedPoints, 5)
  assert.equal(getChallengeDistanceProgress({ ...challenge, title: 'Cel 0,3 m', unit: 'm' }, 0.1).remainingKm, 0.0002)
})

test('wylicza cel w innych jednostkach tylko gdy podano go w opisie', () => {
  const challenge = { title: 'Podbicia', description: 'Wykonaj 100 podbić', mode: 'metric', unit: 'podbić' }
  assert.deepEqual(getChallengeMetricProgress(challenge, 25), {
    completed: 25, target: 100, remaining: 75, percentage: 25
  })
  assert.equal(getChallengeMetricProgress({ ...challenge, description: 'Ćwicz codziennie' }, 25), null)
})

test('przelicza wpisane metry i nie przekracza 100 procent', () => {
  assert.deepEqual(
    getChallengeDistanceProgress({
      title: 'Bieg na 5 kilometrów',
      mode: 'metric',
      unit: 'm'
    }, 6000),
    { completedKm: 6, targetKm: 5, remainingKm: 0, percentage: 100 }
  )
})

test('pomija postęp dla jednostek innych niż dystans lub bez celu w nazwie/opisie', () => {
  assert.equal(getChallengeDistanceProgress({
    title: 'Bieg na czas',
    description: 'Ukończ zadanie.',
    mode: 'metric',
    unit: 'min'
  }, 4), null)
  assert.equal(getChallengeDistanceProgress({
    title: 'Bieg na 5 km',
    mode: 'completion',
    unit: 'km'
  }, 2), null)
})

test('zatwierdza każdy bieg osobno i przyznaje bonus dopiero po osiągnięciu łącznego celu', () => {
  const challenge = {
    title: 'Miesięczny bieg na 10 km',
    mode: 'metric',
    unit: 'km',
    formBonus: 5
  }
  const entries = [{
    athleteId: 7,
    completed: false,
    submittedAt: '2026-12-22',
    status: 'pending',
    runs: [
      { id: 'run-one', date: '2026-12-10', value: 4, status: 'pending', proofPath: 'proof-one', submittedAt: '2026-12-22' },
      { id: 'run-two', date: '2026-12-18', value: 6, status: 'pending', submittedAt: '2026-12-22' }
    ]
  }]

  const firstApproved = reviewChallengeDistanceRun(
    entries, challenge, 7, 'run-one', 'approved', '2026-12-22T12:00:00.000Z'
  )
  assert.equal(firstApproved[0].completed, false)
  assert.equal(firstApproved[0].awardedPoints, 0)
  assert.equal(firstApproved[0].runs[0].proofPath, undefined)

  const goalReached = reviewChallengeDistanceRun(
    firstApproved, challenge, 7, 'run-two', 'approved', '2026-12-22T12:05:00.000Z'
  )
  assert.equal(goalReached[0].completed, true)
  assert.equal(goalReached[0].awardedPoints, 5)

  const revoked = reviewChallengeDistanceRun(
    goalReached, challenge, 7, 'run-two', 'rejected', '2026-12-22T12:10:00.000Z'
  )
  assert.equal(revoked[0].completed, false)
  assert.equal(revoked[0].awardedPoints, 0)
})
