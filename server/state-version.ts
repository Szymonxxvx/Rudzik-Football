export function nextStateUpdatedAt(previous: unknown) {
  const previousTime = typeof previous === 'string' ? Date.parse(previous) : Number.NaN
  return new Date(Math.max(Date.now(),
    Number.isFinite(previousTime) ? previousTime + 1 : 0)).toISOString()
}
