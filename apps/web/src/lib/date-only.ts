/**
 * Date-only helpers shared by the pure rules modules.
 *
 * Dates in the domain are `YYYY-MM-DD` strings. Nothing here uses time zones:
 * a day count is the difference between two local midnights.
 */

const millisecondsPerDay = 24 * 60 * 60 * 1000

export function getStartOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate())
}

/**
 * Whole days from today to the given date. Negative values are in the past.
 * Returns null when the value is not a valid date.
 */
export function getDaysUntil(date: string, today: Date): number | null {
  const target = new Date(`${date}T00:00:00`)

  if (Number.isNaN(target.getTime())) {
    return null
  }

  return Math.ceil(
    (target.getTime() - getStartOfDay(today).getTime()) / millisecondsPerDay
  )
}

export function formatDateInputValue(date: Date): string {
  const year = date.getFullYear()
  const month = `${date.getMonth() + 1}`.padStart(2, "0")
  const day = `${date.getDate()}`.padStart(2, "0")

  return `${year}-${month}-${day}`
}

export function isDateInputValue(value: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value))
}

export function pluralizeDays(days: number): string {
  return Math.abs(days) === 1 ? "day" : "days"
}
