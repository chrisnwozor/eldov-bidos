/**
 * Date-only helpers shared by the pure rules modules.
 *
 * Dates in the domain are `YYYY-MM-DD` strings. Day counts use the shared
 * calendar-day helper in `compliance-rules`, so a daylight saving change cannot
 * add or remove a day.
 */

import { getCalendarDayDifference } from "compliance-rules"

export function getStartOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate())
}

/**
 * Whole days from today to the given date. Negative values are in the past.
 * Returns null when the value is not a valid date.
 */
export function getDaysUntil(date: string, today: Date): number | null {
  return getCalendarDayDifference(date, today)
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
