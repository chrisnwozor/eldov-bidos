/**
 * Pure compliance document expiry rules.
 *
 * No React, browser, storage or cloud imports: this package is shared by the
 * Next.js app and the Azure Functions expiry alert job.
 */

export const complianceDocumentStatuses = [
  "Valid",
  "Expiring Soon",
  "Expired",
  "Missing",
  "Under Review",
] as const

export type ComplianceDocumentStatus =
  (typeof complianceDocumentStatuses)[number]

export type ComplianceDocumentReviewState = "Under Review" | null

/**
 * The minimum document shape that the expiry rules need. The stored
 * ComplianceDocumentRecord is assignable to this type.
 */
export type ExpiryTrackedDocument = {
  id: string
  documentName: string
  documentType: string
  expiryDate: string | null
  fileName: string | null
  reviewState: ComplianceDocumentReviewState
}

export function parseDateInputValue(value: string) {
  return new Date(`${value}T00:00:00`)
}

export function getStartOfDay(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate())
}

const millisecondsPerCalendarDay = 24 * 60 * 60 * 1000

/**
 * Whole calendar days from `from` to `targetDate` (a `YYYY-MM-DD` string).
 *
 * Only the calendar date counts. Both sides become a UTC midnight built from
 * their local year, month and day, so a daylight saving change cannot add or
 * remove a day. Returns null when the value is not a valid date.
 */
export function getCalendarDayDifference(
  targetDate: string,
  from: Date
): number | null {
  const target = parseDateInputValue(targetDate)

  if (Number.isNaN(target.getTime())) {
    return null
  }

  return Math.round(
    (getUtcCalendarDay(target) - getUtcCalendarDay(from)) /
      millisecondsPerCalendarDay
  )
}

function getUtcCalendarDay(date: Date) {
  return Date.UTC(date.getFullYear(), date.getMonth(), date.getDate())
}

export function getDaysUntilExpiry(expiryDate: string, today = new Date()) {
  return getCalendarDayDifference(expiryDate, today) ?? Number.NaN
}

export function getComplianceDocumentStatus(
  document: ExpiryTrackedDocument,
  today = new Date()
): ComplianceDocumentStatus {
  if (!document.fileName) {
    return "Missing"
  }

  if (document.reviewState === "Under Review") {
    return "Under Review"
  }

  if (!document.expiryDate) {
    return "Valid"
  }

  const daysUntilExpiry = getDaysUntilExpiry(document.expiryDate, today)

  if (daysUntilExpiry < 0) {
    return "Expired"
  }

  if (daysUntilExpiry <= 30) {
    return "Expiring Soon"
  }

  return "Valid"
}

export function getComplianceStatusHelper(
  document: ExpiryTrackedDocument,
  today = new Date()
) {
  const status = getComplianceDocumentStatus(document, today)

  if (status === "Missing") {
    return "No file uploaded"
  }

  if (status === "Under Review") {
    return "Awaiting internal review"
  }

  if (!document.expiryDate) {
    return "No expiry date"
  }

  const daysUntilExpiry = getDaysUntilExpiry(document.expiryDate, today)
  const absoluteDays = Math.abs(daysUntilExpiry)
  const dayLabel = absoluteDays === 1 ? "day" : "days"

  if (daysUntilExpiry < 0) {
    return `${absoluteDays} ${dayLabel} overdue`
  }

  if (daysUntilExpiry === 0) {
    return "Expires today"
  }

  return `${daysUntilExpiry} ${dayLabel} remaining`
}

export const documentExpiryBucketIds = [
  "expired",
  "within-7",
  "within-14",
  "within-30",
] as const

export type DocumentExpiryBucketId = (typeof documentExpiryBucketIds)[number]

export type DocumentExpiryBucketDefinition = {
  id: DocumentExpiryBucketId
  label: string
  description: string
}

export const documentExpiryBuckets = [
  {
    id: "expired",
    label: "Expired",
    description: "Past the expiry date. These documents block submissions.",
  },
  {
    id: "within-7",
    label: "Within 7 days",
    description: "Urgent renewal needed this week.",
  },
  {
    id: "within-14",
    label: "Within 14 days",
    description: "Plan the renewal in the next two weeks.",
  },
  {
    id: "within-30",
    label: "Within 30 days",
    description: "Renew before the next bid submission window.",
  },
] as const satisfies readonly DocumentExpiryBucketDefinition[]

export type ExpiringDocumentGroup<TDocument extends ExpiryTrackedDocument> = {
  id: DocumentExpiryBucketId
  label: string
  description: string
  documents: TDocument[]
}

/**
 * Assign a document to one expiry bucket. The buckets do not overlap, so a
 * document is counted once: expired (< 0 days), within 7 (0-7 days),
 * within 14 (8-14 days), within 30 (15-30 days). Documents further away, or
 * without an expiry date, return null.
 */
export function getDocumentExpiryBucket(
  document: ExpiryTrackedDocument,
  today = new Date()
): DocumentExpiryBucketId | null {
  if (!document.expiryDate) {
    return null
  }

  const daysUntilExpiry = getDaysUntilExpiry(document.expiryDate, today)

  if (daysUntilExpiry < 0) {
    return "expired"
  }

  if (daysUntilExpiry <= 7) {
    return "within-7"
  }

  if (daysUntilExpiry <= 14) {
    return "within-14"
  }

  if (daysUntilExpiry <= 30) {
    return "within-30"
  }

  return null
}

export function groupDocumentsByExpiry<TDocument extends ExpiryTrackedDocument>(
  documents: readonly TDocument[],
  today = new Date()
): ExpiringDocumentGroup<TDocument>[] {
  const bucketByDocumentId = new Map<string, DocumentExpiryBucketId>()

  documents.forEach((document) => {
    const bucket = getDocumentExpiryBucket(document, today)

    if (bucket) {
      bucketByDocumentId.set(document.id, bucket)
    }
  })

  return documentExpiryBuckets.map((bucket) => ({
    ...bucket,
    documents: documents.filter(
      (document) => bucketByDocumentId.get(document.id) === bucket.id
    ),
  }))
}

/**
 * Count of documents that need expiry attention (expired or within 30 days).
 * Documents without a file are not counted: they have no expiry evidence.
 */
export function countDocumentsNeedingExpiryAttention(
  documents: readonly ExpiryTrackedDocument[],
  today = new Date()
) {
  return documents.filter(
    (document) =>
      document.fileName !== null && getDocumentExpiryBucket(document, today) !== null
  ).length
}
