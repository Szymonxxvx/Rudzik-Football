import { positions } from '@/constants/positions'

export type Athlete = {
  id: number
  name: string
  position: string
  pin?: string
  shirtNumber?: number
  statsConsentAcceptedAt?: string
  inactive?: boolean
}

export type PositionFilter = 'Wszyscy' | (typeof positions)[number]
