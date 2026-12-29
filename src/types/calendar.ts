export type CalendarCustomEvent = {
  id: number
  date: string
  time?: string
  title: string
  category: 'briefing' | 'event'
  description?: string
}
