export function getCurrentMondayDate(): string {
  const now = new Date()
  const day = now.getDay()
  const diff = now.getDate() - day + (day === 0 ? -6 : 1)
  const monday = new Date(now.setDate(diff))
  return monday.toLocaleDateString('en-CA')
}

export function getCurrentSundayDate(): string {
  const mondayStr = getCurrentMondayDate()
  const d = new Date(mondayStr)
  d.setDate(d.getDate() + 6)
  return d.toLocaleDateString('en-CA')
}

export function getWeekRangeForDate(dateStr: string): { weekStart: string; weekEnd: string } {
  const parsed = new Date(`${dateStr}T12:00:00`)
  if (Number.isNaN(parsed.getTime())) {
    return { weekStart: getCurrentMondayDate(), weekEnd: getCurrentSundayDate() }
  }
  const day = parsed.getDay()
  const diffToMonday = parsed.getDate() - day + (day === 0 ? -6 : 1)
  const monday = new Date(parsed)
  monday.setDate(diffToMonday)
  const sunday = new Date(monday)
  sunday.setDate(monday.getDate() + 6)
  return {
    weekStart: monday.toLocaleDateString('en-CA'),
    weekEnd: sunday.toLocaleDateString('en-CA')
  }
}

export function addDaysToDate(dateStr: string, daysToAdd: number): string {
  const parsed = new Date(`${dateStr}T12:00:00`)
  if (Number.isNaN(parsed.getTime())) return dateStr
  parsed.setDate(parsed.getDate() + daysToAdd)
  return parsed.toLocaleDateString('en-CA')
}

export function buildMonthCells(year: number, monthIndex: number): Array<{ dateStr: string; dayNumber: number; inMonth: boolean }> {
  const firstDayOfMonth = new Date(year, monthIndex, 1)
  const jsWeekday = firstDayOfMonth.getDay()
  const offsetFromMonday = jsWeekday === 0 ? 6 : jsWeekday - 1
  const gridStart = new Date(year, monthIndex, 1 - offsetFromMonday)

  const cells: Array<{ dateStr: string; dayNumber: number; inMonth: boolean }> = []
  for (let i = 0; i < 42; i++) {
    const d = new Date(gridStart)
    d.setDate(gridStart.getDate() + i)
    const y = d.getFullYear()
    const m = String(d.getMonth() + 1).padStart(2, '0')
    const day = String(d.getDate()).padStart(2, '0')
    cells.push({
      dateStr: `${y}-${m}-${day}`,
      dayNumber: d.getDate(),
      inMonth: d.getMonth() === monthIndex
    })
  }
  return cells
}
