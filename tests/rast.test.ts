import { test } from 'vitest'
import assert from 'node:assert/strict'
import { calculateRast } from '../src/utils/rast.ts'

function close(actual: number, expected: number) {
  assert.ok(Math.abs(actual - expected) < 1e-9, `${actual} != ${expected}`)
}

test('analiza sześciu czasów i szczegóły odcinków', () => {
  const result = calculateRast([5, 5, 5, 5, 5, 6.5], 'times')
  assert.ok(result)
  close(result.totalTime, 31.5)
  close(result.minTime, 5)
  close(result.maxTime, 6.5)
  close(result.idealTime, 30)
  close(result.timeDifference, 1.5)
  close(result.averageTime, 5.25)
  close(result.maxSpeedMs, 7)
  close(result.maxSpeedKmh, 25.2)
  close(result.averageSpeedKmh, 24)
  close(result.fatiguePercent, 5)
  assert.deepEqual(result.timeChanges, [0, 0, 0, 0, 1.5])
  assert.equal(result.largestTimeChangeIndex, 4)
  close(result.speedsKmh[5], 35 / 6.5 * 3.6)
  assert.equal(result.enduranceLabel, 'Przeciętna')
  assert.equal(result.profile, 'Średni spadek w serii')
  assert.equal(result.power, undefined)
})

test('pełny protokół oblicza moc, wartości względne i FI', () => {
  const result = calculateRast([5, 5, 5, 5, 5, 6.5], 'power', 80)
  assert.ok(result?.power)
  const power = result.power
  const max = 80 * 35 ** 2 / 5 ** 3
  const min = 80 * 35 ** 2 / 6.5 ** 3
  close(power.max, max)
  close(power.min, min)
  close(power.total, 5 * max + min)
  close(power.average, (5 * max + min) / 6)
  close(power.difference, max - min)
  close(power.relativeMax, max / 80)
  close(power.relativeMin, min / 80)
  close(power.relativeAverage, (5 * max + min) / 6 / 80)
  close(power.fatigueIndex, (max - min) / 31.5)
  close(power.declinePercent, (max - min) / max * 100)
  close(power.changes[4], min - max)
  assert.equal(power.assessment, 'Wysokie zmęczenie (≥10 W/s)')
  assert.equal(calculateRast([5, 5, 5, 5, 5, 6.5], 'power', 40)?.power?.assessment, 'Dobra tolerancja (<10 W/s)')
})

test('progi oceny i ujemne zmiany między sprintami', () => {
  assert.equal(calculateRast([5, 5, 5, 5, 5, 7.5], 'times')?.profile, 'Szybki start, brak wytrzymałości')
  assert.equal(calculateRast([5.51, 5.51, 5.51, 5.51, 5.51, 5.51], 'times')?.profile, 'Równe tempo, brak szybkości max')
  assert.equal(calculateRast([5, 5, 5, 5, 5, 5], 'times')?.profile, 'Bardzo dobra wytrzymałość')
  const improving = calculateRast([6, 5.9, 5.8, 5.7, 5.6, 5.5], 'times')
  assert.ok(improving)
  assert.ok(improving.largestTimeChange < 0)
  close(improving.largestTimeChange, Math.max(...improving.timeChanges))
  const high = calculateRast([5, 5, 5, 5, 5, 6.5], 'power', 1000)
  assert.equal(high?.power?.assessment, 'Wysokie zmęczenie (≥10 W/s)')
  assert.equal(calculateRast([5, 5, 5, 5, 5, 7.4], 'times')?.enduranceLabel, 'Przeciętna')
  const unitMass = calculateRast([5, 5, 5, 5, 5, 6.5], 'power', 1)
  assert.ok(unitMass?.power)
  const boundaryMass = 10 / unitMass.power.fatigueIndex
  assert.equal(calculateRast([5, 5, 5, 5, 5, 6.5], 'power', boundaryMass)?.power?.assessment, 'Wysokie zmęczenie (≥10 W/s)')
  assert.equal(calculateRast([5, 5, 5, 5, 5, 6.5], 'power', boundaryMass - 0.000001)?.power?.assessment, 'Dobra tolerancja (<10 W/s)')
})

test('odrzuca niekompletne, niedodatnie i niefinitywne dane', () => {
  assert.equal(calculateRast([5, 5, 5, 5, 5], 'times'), null)
  assert.equal(calculateRast([5, 5, 5, 5, 5, 0], 'times'), null)
  assert.equal(calculateRast([5, 5, 5, 5, 5, Infinity], 'times'), null)
  assert.equal(calculateRast([5, 5, 5, 5, 5, 5], 'power'), null)
  assert.equal(calculateRast([5, 5, 5, 5, 5, 5], 'power', 0), null)
  assert.equal(calculateRast([Number.MIN_VALUE, 5, 5, 5, 5, 5], 'times'), null)
})
