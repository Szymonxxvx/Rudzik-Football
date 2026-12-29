import type { AsymmetrySettings, SportTestCategory } from '@/types/test'

export const TEST_CATEGORY_LABELS: Record<SportTestCategory, string> = {
  speed: 'Szybkościowe',
  strength: 'Siłowe',
  asymmetry: 'Asymetryczne'
}

export const DEFAULT_ASYMMETRY_SETTINGS: AsymmetrySettings = {
  greenMax: 10,
  yellowMax: 15
}
