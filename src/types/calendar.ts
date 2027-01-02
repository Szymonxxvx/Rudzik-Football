export type CalendarCustomEvent = {
  id: number
  date: string
  time?: string
  title: string
  category: 'briefing' | 'event'
  description?: string
}

export type UnifiedCalendarItem = {
  uid: string
  sourceType: 'match' | 'training' | 'briefing' | 'event'
  sourceId: number
  date: string
  time: string
  shortLabel: string
  fullTitle: string
  subtitle?: string
  description?: string
  status?: 'planned' | 'completed'
  matchType?: 'league' | 'friendly'
  meetingTime?: string
  location?: string
}
