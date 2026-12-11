import { describe, expect, it } from "vitest"

import { getDaysUntil } from "@/lib/date-only"

function localDate(year: number, month: number, day: number) {
  return new Date(year, month - 1, day)
}

describe("getDaysUntil", () => {
  it("counts calendar days across the March daylight saving change", () => {
    expect(getDaysUntil("2026-03-31", localDate(2026, 3, 1))).toBe(30)
    expect(getDaysUntil("2026-03-08", localDate(2026, 3, 1))).toBe(7)
    expect(getDaysUntil("2026-03-01", localDate(2026, 3, 31))).toBe(-30)
  })

  it("counts calendar days across the November daylight saving change", () => {
    expect(getDaysUntil("2026-11-30", localDate(2026, 10, 25))).toBe(36)
    expect(getDaysUntil("2026-11-01", localDate(2026, 10, 25))).toBe(7)
    expect(getDaysUntil("2026-10-25", localDate(2026, 11, 30))).toBe(-36)
  })

  it("counts the same day as zero and keeps the sign for past dates", () => {
    expect(getDaysUntil("2026-03-01", localDate(2026, 3, 1))).toBe(0)
    expect(getDaysUntil("2026-02-28", localDate(2026, 3, 1))).toBe(-1)
  })

  it("returns null for an invalid date", () => {
    expect(getDaysUntil("not-a-date", localDate(2026, 3, 1))).toBeNull()
  })
})
