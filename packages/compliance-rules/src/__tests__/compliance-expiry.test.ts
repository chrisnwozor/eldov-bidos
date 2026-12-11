import { describe, expect, it } from "vitest"

import {
  countDocumentsNeedingExpiryAttention,
  getComplianceDocumentStatus,
  getComplianceStatusHelper,
  getDaysUntilExpiry,
  getDocumentExpiryBucket,
  groupDocumentsByExpiry,
  type ExpiryTrackedDocument,
} from "../index"

const today = new Date("2026-08-01T09:30:00")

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

describe("compliance expiry status", () => {
  it("counts whole days from the start of today", () => {
    expect(getDaysUntilExpiry("2026-08-01", today)).toBe(0)
    expect(getDaysUntilExpiry("2026-08-08", today)).toBe(7)
    expect(getDaysUntilExpiry("2026-07-31", today)).toBe(-1)
  })

  it("counts calendar days across daylight saving changes", () => {
    expect(getDaysUntilExpiry("2026-03-31", new Date(2026, 2, 1))).toBe(30)
    expect(getDaysUntilExpiry("2026-11-30", new Date(2026, 9, 25))).toBe(36)
    expect(getDaysUntilExpiry("2026-03-01", new Date(2026, 2, 31))).toBe(-30)
  })

  it("returns Valid when the document has no expiry date", () => {
    expect(
      getComplianceDocumentStatus(createDocument({ expiryDate: null }), today)
    ).toBe("Valid")
  })

  it("returns Expiring Soon within 30 days and Expired before today", () => {
    expect(
      getComplianceDocumentStatus(
        createDocument({ expiryDate: "2026-08-31" }),
        today
      )
    ).toBe("Expiring Soon")
    expect(
      getComplianceDocumentStatus(
        createDocument({ expiryDate: "2026-09-01" }),
        today
      )
    ).toBe("Valid")
    expect(
      getComplianceDocumentStatus(
        createDocument({ expiryDate: "2026-07-31" }),
        today
      )
    ).toBe("Expired")
  })

  it("reports a missing file before an expiry date", () => {
    expect(
      getComplianceDocumentStatus(
        createDocument({ fileName: null, expiryDate: "2026-07-01" }),
        today
      )
    ).toBe("Missing")
  })

  it("reports internal review before expiry", () => {
    expect(
      getComplianceDocumentStatus(
        createDocument({ reviewState: "Under Review", expiryDate: "2026-07-01" }),
        today
      )
    ).toBe("Under Review")
  })

  it("describes the remaining or overdue time", () => {
    expect(
      getComplianceStatusHelper(
        createDocument({ expiryDate: "2026-08-01" }),
        today
      )
    ).toBe("Expires today")
    expect(
      getComplianceStatusHelper(
        createDocument({ expiryDate: "2026-07-29" }),
        today
      )
    ).toBe("3 days overdue")
    expect(
      getComplianceStatusHelper(
        createDocument({ expiryDate: "2026-08-02" }),
        today
      )
    ).toBe("1 day remaining")
    expect(
      getComplianceStatusHelper(
        createDocument({ expiryDate: null }),
        today
      )
    ).toBe("No expiry date")
  })
})

describe("document expiry buckets", () => {
  it("assigns each document to one non-overlapping window", () => {
    expect(
      getDocumentExpiryBucket(createDocument({ expiryDate: "2026-07-01" }), today)
    ).toBe("expired")
    expect(
      getDocumentExpiryBucket(createDocument({ expiryDate: "2026-08-01" }), today)
    ).toBe("within-7")
    expect(
      getDocumentExpiryBucket(createDocument({ expiryDate: "2026-08-10" }), today)
    ).toBe("within-14")
    expect(
      getDocumentExpiryBucket(createDocument({ expiryDate: "2026-08-20" }), today)
    ).toBe("within-30")
    expect(
      getDocumentExpiryBucket(createDocument({ expiryDate: "2026-10-01" }), today)
    ).toBeNull()
    expect(
      getDocumentExpiryBucket(createDocument({ expiryDate: null }), today)
    ).toBeNull()
  })

  it("handles the window boundaries exactly", () => {
    expect(
      getDocumentExpiryBucket(createDocument({ expiryDate: "2026-08-01" }), today)
    ).toBe("within-7")
    expect(
      getDocumentExpiryBucket(createDocument({ expiryDate: "2026-08-07" }), today)
    ).toBe("within-7")
    expect(
      getDocumentExpiryBucket(createDocument({ expiryDate: "2026-08-08" }), today)
    ).toBe("within-7")
    expect(
      getDocumentExpiryBucket(createDocument({ expiryDate: "2026-08-09" }), today)
    ).toBe("within-14")
    expect(
      getDocumentExpiryBucket(createDocument({ expiryDate: "2026-08-15" }), today)
    ).toBe("within-14")
    expect(
      getDocumentExpiryBucket(createDocument({ expiryDate: "2026-08-16" }), today)
    ).toBe("within-30")
    expect(
      getDocumentExpiryBucket(createDocument({ expiryDate: "2026-08-31" }), today)
    ).toBe("within-30")
    expect(
      getDocumentExpiryBucket(createDocument({ expiryDate: "2026-09-01" }), today)
    ).toBeNull()
  })

  it("treats yesterday as expired and today as still valid", () => {
    expect(
      getDocumentExpiryBucket(createDocument({ expiryDate: "2026-07-31" }), today)
    ).toBe("expired")
    expect(
      getDocumentExpiryBucket(createDocument({ expiryDate: "2026-08-01" }), today)
    ).not.toBe("expired")
  })

  it("groups documents by bucket and keeps the bucket order", () => {
    const groups = groupDocumentsByExpiry(
      [
        createDocument({ id: "expired", expiryDate: "2026-07-01" }),
        createDocument({ id: "seven", expiryDate: "2026-08-05" }),
        createDocument({ id: "fourteen", expiryDate: "2026-08-12" }),
        createDocument({ id: "thirty", expiryDate: "2026-08-25" }),
        createDocument({ id: "later", expiryDate: "2026-12-01" }),
      ],
      today
    )

    expect(groups.map((group) => group.id)).toEqual([
      "expired",
      "within-7",
      "within-14",
      "within-30",
    ])
    expect(groups[0].documents.map((document) => document.id)).toEqual([
      "expired",
    ])
    expect(groups[1].documents.map((document) => document.id)).toEqual(["seven"])
    expect(groups[2].documents.map((document) => document.id)).toEqual([
      "fourteen",
    ])
    expect(groups[3].documents.map((document) => document.id)).toEqual([
      "thirty",
    ])
  })

  it("puts every dated document in exactly one group", () => {
    const groups = groupDocumentsByExpiry(
      [
        createDocument({ id: "a", expiryDate: "2026-07-01" }),
        createDocument({ id: "b", expiryDate: "2026-08-01" }),
        createDocument({ id: "c", expiryDate: "2026-08-08" }),
        createDocument({ id: "d", expiryDate: "2026-08-15" }),
        createDocument({ id: "e", expiryDate: "2026-08-31" }),
        createDocument({ id: "f", expiryDate: "2026-09-01" }),
        createDocument({ id: "g", expiryDate: null }),
      ],
      today
    )
    const groupedIds = groups.flatMap((group) =>
      group.documents.map((document) => document.id)
    )

    expect(groupedIds.sort()).toEqual(["a", "b", "c", "d", "e"])
    expect(new Set(groupedIds).size).toBe(groupedIds.length)
  })

  it("counts only documents with a file that need renewal", () => {
    expect(
      countDocumentsNeedingExpiryAttention(
        [
          createDocument({ id: "expired", expiryDate: "2026-07-01" }),
          createDocument({ id: "soon", expiryDate: "2026-08-20" }),
          createDocument({ id: "later", expiryDate: "2026-12-01" }),
          createDocument({ id: "missing", fileName: null, expiryDate: null }),
        ],
        today
      )
    ).toBe(2)
  })
})
