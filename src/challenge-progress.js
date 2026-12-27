function isRecord(value) {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isDateOnly(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const parsed = new Date(`${value}T00:00:00Z`)
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value
}

export function isChallengeDistanceEntry(value) {
  if (!isRecord(value)) return false
  const entry = value
  if (
    typeof entry.athleteId !== 'number' ||
    typeof entry.completed !== 'boolean' ||
    typeof entry.submittedAt !== 'string' ||
    entry.runs !== undefined && !Array.isArray(entry.runs)
  ) return false
  return !Array.isArray(entry.runs) || entry.runs.every(run => {
    if (!isRecord(run)) return false
    const status = run.status
    return typeof run.id === 'string' &&
      /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(run.id) &&
      isDateOnly(run.date) &&
      typeof run.value === 'number' && Number.isFinite(run.value) && run.value > 0 &&
      (status === 'pending' || status === 'approved' || status === 'rejected') &&
      typeof run.submittedAt === 'string' &&
      (status === 'pending' || typeof run.reviewedAt === 'string') &&
      run.proofImage === undefined
  })
}

export function distanceUnitInKilometers(unit) {
  const normalized = unit.trim().toLocaleLowerCase('pl').replace(/\.$/, '')
  if (['km', 'kilometr', 'kilometry', 'kilometrów', 'kilometrow', 'kilometra', 'kilometrach'].includes(normalized)) {
    return 1
  }
  if (['m', 'metr', 'metry', 'metrów', 'metrow', 'metra', 'metrach'].includes(normalized)) {
    return 0.001
  }
  return null
}

export function isChallengeDistanceMetric(challenge) {
  return challenge.mode === 'metric' && Boolean(challenge.unit && distanceUnitInKilometers(challenge.unit) !== null)
}

export function sumChallengeValues(values) {
  const parts = values.filter(Number.isFinite).map(value => {
    const [mantissa, exponent = '0'] = value.toString().toLowerCase().split('e')
    const [whole, fraction = ''] = mantissa.split('.')
    return { digits: BigInt(whole + fraction), exponent: Number(exponent) - fraction.length }
  })
  if (!parts.length) return 0
  const exponent = Math.min(...parts.map(part => part.exponent))
  const total = parts.reduce((sum, part) => sum + part.digits * 10n ** BigInt(part.exponent - exponent), 0n)
  return Number(`${total}e${exponent}`)
}

function distanceInKilometers(value, unitScale) {
  if (unitScale === 1) return value
  const [mantissa, exponent = '0'] = value.toString().toLowerCase().split('e')
  return Number(`${mantissa}e${Number(exponent) - 3}`)
}

export function getApprovedChallengeValue(entry) {
  if (!entry) return 0
  const legacy = entry.completed && (entry.status === 'approved' || entry.status === undefined) &&
    typeof entry.value === 'number' ? entry.value : 0
  return sumChallengeValues([legacy, ...(entry.runs ?? [])
    .filter(run => run.status === 'approved')
    .map(run => run.value)])
}

export function getChallengeDistanceTargetKm(challenge) {
  if (challenge.mode !== 'metric') return null
  const targetMatch = `${challenge.title}\n${challenge.description ?? ''}`.match(
    /(?:^|[^\d.,])(\d+(?:[.,]\d+)?)\s*(kilometr(?:y|ów|ow|a|ach)?|km|metr(?:y|ów|ow|ach)?|m)(?=$|[\s,.;:!?)}\]/])/i
  )
  if (!targetMatch) return null

  const parsedTarget = Number(targetMatch[1].replace(',', '.'))
  const targetScale = distanceUnitInKilometers(targetMatch[2])
  if (!Number.isFinite(parsedTarget) || parsedTarget <= 0 || targetScale === null) return null
  return distanceInKilometers(parsedTarget, targetScale)
}

export function getChallengeDistanceProgress(challenge, currentValue) {
  if (challenge.mode !== 'metric' || !challenge.unit || !Number.isFinite(currentValue)) return null

  const valueScale = distanceUnitInKilometers(challenge.unit)
  if (valueScale === null) return null

  const targetKm = getChallengeDistanceTargetKm(challenge)
  if (targetKm === null) return null
  const completedKm = Math.max(0, distanceInKilometers(currentValue, valueScale))
  const remainingKm = Math.max(0, sumChallengeValues([targetKm, -completedKm]))
  const percentage = completedKm >= targetKm
    ? 100
    : Math.min(99.9, Math.round((completedKm / targetKm) * 1000) / 10)

  return { completedKm, targetKm, remainingKm, percentage }
}

export function getChallengeMetricProgress(challenge, currentValue) {
  if (challenge.mode !== 'metric' || !challenge.unit || !Number.isFinite(currentValue)) return null
  const unit = challenge.unit.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  if (!unit) return null
  const match = `${challenge.title}\n${challenge.description ?? ''}`.match(
    new RegExp(`(?:^|[^\\d.,])(\\d+(?:[.,]\\d+)?)\\s*${unit}(?=$|[\\s,.;:!?)}\\]/])`, 'i')
  )
  const target = match ? Number(match[1].replace(',', '.')) : 0
  if (!Number.isFinite(target) || target <= 0) return null
  const completed = Math.max(0, currentValue)
  return {
    completed,
    target,
    remaining: Math.max(0, sumChallengeValues([target, -completed])),
    percentage: completed >= target ? 100 : Math.min(99.9, Math.round(completed / target * 1000) / 10)
  }
}

export function reviewChallengeDistanceRun(entries, challenge, athleteId, runId, decision, reviewedAt) {
  const entry = entries.find(item => item.athleteId === athleteId)
  const run = entry?.runs?.find(item => item.id === runId)
  if (!entry || !run || run.status === 'rejected' || run.status === 'approved' && decision === 'approved') {
    return entries
  }

  const updatedRuns = (entry.runs ?? []).map(item => {
    if (item.id !== runId) return item
    return {
      id: item.id,
      date: item.date,
      value: item.value,
      status: decision,
      note: item.note,
      submittedAt: item.submittedAt,
      reviewedAt
    }
  })
  const unitScale = challenge.unit ? distanceUnitInKilometers(challenge.unit) : null
  const previousLegacyValue = entry.completed && (entry.status === 'approved' || entry.status === undefined) &&
    typeof entry.value === 'number' && unitScale !== null
      ? entry.value
      : 0
  const approvedValue = sumChallengeValues([
    previousLegacyValue,
    ...updatedRuns.filter(item => item.status === 'approved' && unitScale !== null)
      .map(item => item.value)
  ])
  const approvedRunsKm = unitScale === null ? 0 : distanceInKilometers(approvedValue, unitScale)
  const targetKm = getChallengeDistanceTargetKm(challenge)
  const completed = targetKm !== null && approvedRunsKm >= targetKm ||
    previousLegacyValue > 0 && entry.completed && (entry.status === 'approved' || entry.status === undefined)
  const hasPendingRuns = updatedRuns.some(item => item.status === 'pending')
  const awardedPoints = completed && typeof challenge.formBonus === 'number'
    ? Math.max(0, Math.min(10, Math.round(challenge.formBonus)))
    : 0
  const updatedEntry = {
    ...entry,
    runs: updatedRuns,
    completed,
    status: completed ? 'approved' : hasPendingRuns ? 'pending' : 'rejected',
    reviewedAt,
    awardedPoints
  }
  return entries.map(item => item.athleteId === athleteId ? updatedEntry : item)
}
