import type { SportTest, SportTestCategory, TestBodyPart } from '@/types/test'

export function getSportTestCategory(test: SportTest): SportTestCategory {
  if (test.category === 'speed' || test.category === 'strength' || test.category === 'asymmetry') {
    return test.category
  }
  if (test.type === 'bilateral') return 'asymmetry'
  return test.category === 'technical' ? 'strength' : 'speed'
}

export function getTestBodyPart(test: SportTest): TestBodyPart | null {
  return test.bodyPart ?? test.legTarget ?? null
}

export function parseAttempts(value: string): number[] {
  return value
    .split(/[;,\s]+/)
    .map(item => Number(item.replace(',', '.')))
    .filter(value => Number.isFinite(value) && value > 0)
}

export function bestAttempt(values: number[], direction: 'higher' | 'lower') {
  if (!values.length) return null
  return direction === 'higher'
    ? Math.max(...values)
    : Math.min(...values)
}

export function getDifference(value: number, norm: number, direction: 'higher' | 'lower') {
  return direction === 'higher' ? norm - value : value - norm
}
