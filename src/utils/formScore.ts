export function normalizeFormScore(rawVal: number): number {
  if (!Number.isFinite(rawVal)) return 50
  const scaled = rawVal <= 15 ? rawVal * 10 : rawVal
  return Math.round(Math.min(100, Math.max(0, scaled)))
}

export function getFormStatusInfo(score: number) {
  const pts = normalizeFormScore(score)
  if (pts >= 80) {
    return {
      bg: '#431407',
      border: '#f97316',
      color: '#fed7aa',
      emoji: '🔥',
      label: 'Znakomita',
      upperLabel: '🔥 ZNAKOMITA'
    }
  }
  if (pts >= 65) {
    return {
      bg: '#13362b',
      border: '#21634b',
      color: '#86efac',
      emoji: '🟢',
      label: 'Dobra',
      upperLabel: '🟢 DOBRA'
    }
  }
  if (pts >= 48) {
    return {
      bg: '#3d2e14',
      border: '#75561e',
      color: '#fcd34d',
      emoji: '🟡',
      label: 'Neutralna',
      upperLabel: '🟡 NEUTRALNA'
    }
  }
  return {
    bg: '#48232c',
    border: '#783743',
    color: '#fecaca',
    emoji: '🔴',
    label: 'Słabsza',
    upperLabel: '🔴 SŁABSZA'
  }
}

export function getTrainingRatingStyle(rating: number) {
  if (rating >= 8) {
    return {
      bg: '#13362b',
      border: '#21634b',
      color: '#86efac',
      label: 'Bardzo dobry'
    }
  }
  if (rating >= 5) {
    return {
      bg: '#3d2e14',
      border: '#75561e',
      color: '#fcd34d',
      label: 'Przeciętny / OK'
    }
  }
  return {
    bg: '#48232c',
    border: '#783743',
    color: '#fecaca',
    label: 'Do poprawy'
  }
}
