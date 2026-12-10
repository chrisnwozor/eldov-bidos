import { describe, expect, it } from "vitest"

import type { ExpiryTrackedDocument } from "compliance-rules"

import { buildExpirySummary, describeDaysLeft } from "../summary"

const today = new Date("2026-12-10T09:00:00")
const appUrl = "https://bidos.example.com"

function createDocument(
  overrides: Partial<ExpiryTrackedDocument> = {}
): ExpiryTrackedDocument {
  return {
    id: "tax-clearance",
    documentName: "Tax Clearance Certificate",
    documentType: "Tax Clearance Certificate",
    expiryDate: "2026-12-31",
    fileName: "tax-clearance.pdf",
    reviewState: null,
    ...overrides,
  }
}

describe("describeDaysLeft", () => {
  it("describes overdue, today and future dates", () => {
    expect(describeDaysLeft("2026-12-09", today)).toBe("1 day overdue")
    expect(describeDaysLeft("2026-12-05", today)).toBe("5 days overdue")
    expect(describeDaysLeft("2026-12-10", today)).toBe("Expires today")
    expect(describeDaysLeft("2026-12-11", today)).toBe("1 day left")
    expect(describeDaysLeft("2026-12-17", today)).toBe("7 days left")
  })
})

describe("buildExpirySummary", () => {
  it("builds the subject from the expired and 30-day counts", () => {
    const summary = buildExpirySummary(
      [
        createDocument({ id: "expired-1", expiryDate: "2026-12-01" }),
        createDocument({ id: "expired-2", expiryDate: "2026-12-05" }),
        createDocument({ id: "expired-3", expiryDate: "2026-12-09" }),
        createDocument({ id: "soon-7", expiryDate: "2026-12-15" }),
        createDocument({ id: "soon-30", expiryDate: "2026-12-30" }),
        createDocument({ id: "later", expiryDate: "2027-06-01" }),
      ],
      { today, appUrl }
    )

    expect(summary.subject).toBe(
      "Eldov BidOS: 3 expired, 2 expiring within 30 days"
    )
    expect(summary.counts).toEqual({
      expired: 3,
      within7: 1,
      within14: 0,
      within30: 1,
      total: 5,
    })
    expect(summary.hasDocuments).toBe(true)
  })

  it("assigns the exact 7, 14 and 30 day boundaries to one group each", () => {
    const summary = buildExpirySummary(
      [
        createDocument({ id: "today", expiryDate: "2026-12-10" }),
        createDocument({ id: "day-7", expiryDate: "2026-12-17" }),
        createDocument({ id: "day-8", expiryDate: "2026-12-18" }),
        createDocument({ id: "day-14", expiryDate: "2026-12-24" }),
        createDocument({ id: "day-15", expiryDate: "2026-12-25" }),
        createDocument({ id: "day-30", expiryDate: "2027-01-09" }),
        createDocument({ id: "day-31", expiryDate: "2027-01-10" }),
        createDocument({ id: "no-expiry", expiryDate: null }),
      ],
      { today, appUrl }
    )
    const groupedIds = summary.groups.flatMap((group) =>
      group.documents.map((document) => document.id)
    )

    expect(groupedIds.sort()).toEqual([
      "day-14",
      "day-15",
      "day-30",
      "day-7",
      "day-8",
      "today",
    ])
    expect(summary.counts).toEqual({
      expired: 0,
      within7: 2,
      within14: 2,
      within30: 2,
      total: 6,
    })
  })

  it("shows the name once and drops the type column when they match", () => {
    const summary = buildExpirySummary(
      [
        createDocument({
          id: "itf",
          documentName: "ITF Compliance Certificate",
          documentType: "ITF Compliance Certificate",
          expiryDate: "2026-12-05",
        }),
      ],
      { today, appUrl }
    )

    expect(summary.html.split("ITF Compliance Certificate")).toHaveLength(2)
    expect(summary.html).not.toContain(">Type<")
    expect(summary.html).toContain("2026-12-05")
    expect(summary.html).toContain("5 days overdue")
    expect(summary.html).toContain("Expired (1)")
    expect(summary.html).toContain(
      'href="https://bidos.example.com/compliance"'
    )
    expect(summary.plainText.split("ITF Compliance Certificate")).toHaveLength(2)
    expect(summary.plainText).toContain(
      "- ITF Compliance Certificate | 2026-12-05 | 5 days overdue"
    )
  })

  it("shows the type as a secondary line only when it differs from the name", () => {
    const summary = buildExpirySummary(
      [
        createDocument({
          id: "cac",
          documentName: "CAC Status Report",
          documentType: "CAC Status Report 2026",
          expiryDate: "2026-12-05",
        }),
      ],
      { today, appUrl }
    )

    expect(summary.html).toContain("CAC Status Report 2026")
    expect(summary.html).not.toContain(">Type<")
    expect(summary.plainText).toContain(
      "- CAC Status Report (CAC Status Report 2026) | 2026-12-05 | 5 days overdue"
    )
  })

  it("includes the expiry date, days left and link in the plain-text body", () => {
    const summary = buildExpirySummary(
      [
        createDocument({
          id: "itf",
          documentName: "ITF Compliance Certificate",
          documentType: "ITF Compliance Certificate",
          expiryDate: "2026-12-05",
        }),
      ],
      { today, appUrl }
    )

    expect(summary.plainText).toContain("ITF Compliance Certificate")
    expect(summary.plainText).toContain("2026-12-05")
    expect(summary.plainText).toContain("5 days overdue")
    expect(summary.plainText).toContain("EXPIRED (1)")
    expect(summary.plainText).toContain(
      "Open the compliance vault: https://bidos.example.com/compliance"
    )
  })

  it("escapes HTML in document names", () => {
    const summary = buildExpirySummary(
      [
        createDocument({
          id: "unsafe",
          documentName: "<script>alert(1)</script>",
          expiryDate: "2026-12-05",
        }),
      ],
      { today, appUrl }
    )

    expect(summary.html).not.toContain("<script>alert(1)</script>")
    expect(summary.html).toContain("&lt;script&gt;alert(1)&lt;/script&gt;")
  })

  it("keeps every expiring document in exactly one group", () => {
    const documents = [
      createDocument({ id: "expired", expiryDate: "2026-12-01" }),
      createDocument({ id: "seven", expiryDate: "2026-12-17" }),
      createDocument({ id: "fourteen", expiryDate: "2026-12-24" }),
      createDocument({ id: "thirty", expiryDate: "2027-01-09" }),
      createDocument({ id: "later", expiryDate: "2027-06-01" }),
      createDocument({ id: "no-expiry", expiryDate: null }),
    ]
    const summary = buildExpirySummary(documents, { today, appUrl })
    const groupedIds = summary.groups.flatMap((group) =>
      group.documents.map((document) => document.id)
    )

    expect(summary.groups).toHaveLength(4)
    expect(new Set(groupedIds).size).toBe(groupedIds.length)
    expect(groupedIds).toHaveLength(4)
  })

  it("returns an empty summary with no counts when nothing is expiring", () => {
    const summary = buildExpirySummary([], { today, appUrl })

    expect(summary.subject).toBe(
      "Eldov BidOS: no compliance documents expiring"
    )
    expect(summary.counts).toEqual({
      expired: 0,
      within7: 0,
      within14: 0,
      within30: 0,
      total: 0,
    })
    expect(summary.hasDocuments).toBe(false)
    expect(summary.html).toContain(
      "No compliance document is expired or expiring within 30 days."
    )
    expect(summary.plainText).toContain(
      "No compliance document is expired or expiring within 30 days."
    )
  })
})
