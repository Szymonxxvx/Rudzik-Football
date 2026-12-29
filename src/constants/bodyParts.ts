import type { TestBodyPart } from '@/types/test'

export const BODY_PART_LABELS: Record<TestBodyPart, string> = {
  chest: 'Klatka piersiowa',
  backShoulders: 'Plecy / Barki',
  arms: 'Ramiona',
  core: 'Brzuch / Core',
  bothLegs: 'Obie nogi',
  rightLeg: 'Prawa noga',
  leftLeg: 'Lewa noga'
}

export const TEST_BODY_PART_OPTIONS: Array<{ value: TestBodyPart; label: string }> = [
  { value: 'chest', label: BODY_PART_LABELS.chest },
  { value: 'backShoulders', label: BODY_PART_LABELS.backShoulders },
  { value: 'arms', label: BODY_PART_LABELS.arms },
  { value: 'core', label: BODY_PART_LABELS.core },
  { value: 'bothLegs', label: BODY_PART_LABELS.bothLegs },
  { value: 'rightLeg', label: BODY_PART_LABELS.rightLeg },
  { value: 'leftLeg', label: BODY_PART_LABELS.leftLeg }
]
