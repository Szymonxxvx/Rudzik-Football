export type RastMethod = 'times' | 'power'

export type RastResult = {
  method: RastMethod
  distance: number
  times: number[]
  totalTime: number
  minTime: number
  maxTime: number
  idealTime: number
  timeDifference: number
  averageTime: number
  maxSpeedKmh: number
  maxSpeedMs: number
  averageSpeedKmh: number
  fatiguePercent: number
  timeChanges: number[]
  largestTimeChange: number
  largestTimeChangeIndex: number
  speedsKmh: number[]
  profile: string
  enduranceLabel: string
  power?: {
    mass: number
    values: number[]
    total: number
    max: number
    min: number
    average: number
    difference: number
    relativeMax: number
    relativeMin: number
    relativeAverage: number
    fatigueIndex: number
    declinePercent: number
    changes: number[]
    assessment: string
    description: string
  }
}

function compareThreshold(value: number, threshold: number): number {
  const tolerance = Number.EPSILON * Math.max(1, Math.abs(value), Math.abs(threshold)) * 8
  if (Math.abs(value - threshold) <= tolerance) return 0
  return value < threshold ? -1 : 1
}

export function calculateRast(times: number[], method: RastMethod, mass?: number): RastResult | null {
  if (times.length !== 6 || times.some(time => !Number.isFinite(time) || time <= 0)) return null
  if (method === 'power' && (mass === undefined || !Number.isFinite(mass) || mass <= 0)) return null

  const distance = 35
  const totalTime = times.reduce((sum, time) => sum + time, 0)
  const minTime = Math.min(...times)
  const maxTime = Math.max(...times)
  const idealTime = 6 * minTime
  const fatiguePercent = (totalTime - idealTime) / idealTime * 100
  const timeChanges = times.slice(1).map((time, index) => time - times[index])
  const largestTimeChange = Math.max(...timeChanges)
  const result: RastResult = {
    method,
    distance,
    times: [...times],
    totalTime,
    minTime,
    maxTime,
    idealTime,
    timeDifference: maxTime - minTime,
    averageTime: totalTime / 6,
    maxSpeedKmh: distance / minTime * 3.6,
    maxSpeedMs: distance / minTime,
    averageSpeedKmh: 6 * distance / totalTime * 3.6,
    fatiguePercent,
    timeChanges,
    largestTimeChange,
    largestTimeChangeIndex: timeChanges.indexOf(largestTimeChange),
    speedsKmh: times.map(time => distance / time * 3.6),
    profile: minTime <= 5.15 && compareThreshold(fatiguePercent, 8) > 0
      ? 'Szybki start, brak wytrzymałości'
      : minTime > 5.50 && compareThreshold(fatiguePercent, 5) < 0
        ? 'Równe tempo, brak szybkości max'
        : compareThreshold(fatiguePercent, 5) < 0
          ? 'Bardzo dobra wytrzymałość'
          : 'Średni spadek w serii',
    enduranceLabel: compareThreshold(fatiguePercent, 5) < 0
      ? 'Bardzo dobra wytrzymałość szybkościowa'
      : compareThreshold(fatiguePercent, 8) <= 0 ? 'Przeciętna' : 'Duży spadek tempa'
  }

  if (method === 'power' && mass !== undefined) {
    const values = times.map(time => mass * distance ** 2 / time ** 3)
    const total = values.reduce((sum, value) => sum + value, 0)
    const max = Math.max(...values)
    const min = Math.min(...values)
    const difference = max - min
    const fatigueIndex = difference / totalTime
    result.power = {
      mass,
      values,
      total,
      max,
      min,
      average: total / 6,
      difference,
      relativeMax: max / mass,
      relativeMin: min / mass,
      relativeAverage: total / 6 / mass,
      fatigueIndex,
      declinePercent: difference / max * 100,
      changes: values.slice(1).map((value, index) => value - values[index]),
      assessment: compareThreshold(fatigueIndex, 10) < 0 ? 'Dobra tolerancja (<10 W/s)' : 'Wysokie zmęczenie (≥10 W/s)',
      description: compareThreshold(fatigueIndex, 10) < 0
        ? 'Wysoka zdolność podtrzymywania mocy beztlenowej i dobra tolerancja zakwaszenia.'
        : 'Szybki spadek mocy w trakcie serii — zalecana poprawa wytrzymałości beztlenowej.'
    }
  }

  const numbers = [
    result.totalTime, result.idealTime, result.fatiguePercent, result.maxSpeedKmh,
    result.maxSpeedMs, result.averageSpeedKmh, ...result.speedsKmh, ...result.timeChanges,
    ...(result.power ? [
      ...result.power.values, result.power.total, result.power.relativeMax,
      result.power.relativeMin, result.power.relativeAverage, result.power.fatigueIndex,
      result.power.declinePercent, ...result.power.changes
    ] : [])
  ]
  return numbers.every(Number.isFinite) ? result : null
}
