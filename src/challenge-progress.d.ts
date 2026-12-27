export type ChallengeDistanceProgress = {
  completedKm: number
  targetKm: number
  remainingKm: number
  percentage: number
}

export type ChallengeDistanceRun = {
  id: string
  date: string
  value: number
  status: 'pending' | 'approved' | 'rejected'
  proofPath?: string
  proofImage?: string
  note?: string
  submittedAt: string
  reviewedAt?: string
}

export type ChallengeDistanceEntry = {
  athleteId: number
  value?: number
  completed: boolean
  submittedAt: string
  status?: 'pending' | 'approved' | 'rejected'
  reviewedAt?: string
  awardedPoints?: number
  runs?: ChallengeDistanceRun[]
}

type DistanceChallenge = {
  title: string
  description?: string
  mode: 'metric' | 'completion'
  unit?: string
  formBonus?: number
}

export function isChallengeDistanceEntry(value: unknown): value is ChallengeDistanceEntry
export function distanceUnitInKilometers(unit: string): number | null
export function isChallengeDistanceMetric(challenge: Pick<DistanceChallenge, 'mode' | 'unit'>): boolean
export function sumChallengeValues(values: number[]): number
export function getApprovedChallengeValue(entry: ChallengeDistanceEntry | undefined): number
export function getChallengeDistanceTargetKm(challenge: DistanceChallenge): number | null
export function getChallengeMetricProgress(
  challenge: DistanceChallenge,
  currentValue: number
): { completed: number; target: number; remaining: number; percentage: number } | null
export function getChallengeDistanceProgress(
  challenge: DistanceChallenge,
  currentValue: number
): ChallengeDistanceProgress | null
export function reviewChallengeDistanceRun(
  entries: ChallengeDistanceEntry[],
  challenge: DistanceChallenge,
  athleteId: number,
  runId: string,
  decision: 'approved' | 'rejected',
  reviewedAt: string
): ChallengeDistanceEntry[]
